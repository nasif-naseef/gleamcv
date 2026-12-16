// Reading the resume back out of a Shortlist PDF. PDFs printed by the
// shortlist-resume engine carry the resume's backup file as an embedded file
// (/EmbeddedFiles, named shortlist-resume.json, AFRelationship /Source). This
// finds it without a full PDF parser, so the app loads only this small module
// when someone opens a PDF. Incoming PDFs are untrusted: sizes are capped, and
// the text found goes through parseBackup's normaliser like any backup file.
// Browser prints (the editor's Download PDF) can't attach files, so they have none.
import { BACKUP_FORMAT } from "./library.js";

export const SOURCE_NAME = "shortlist-resume.json";
export const MAX_PDF_BYTES = 20 * 1024 * 1024; // a resume PDF is far smaller
export const MAX_MARKERS = 16; // embedded-file objects examined in one PDF
export const MAX_SOURCE_BYTES = 2 * 1024 * 1024; // the backup itself, after inflating

export const NO_SOURCE_MESSAGE =
  "That PDF has no Shortlist resume data in it. Only PDFs printed by the shortlist-resume engine carry it (PDFs printed from the browser can't). Open the backup file (.json) instead.";

export const isPdf = (bytes) => bytes.length >= 5 && String.fromCharCode(...bytes.subarray(0, 5)) === "%PDF-";

// Inflates zlib data, stopping at `limit` bytes. Trailing bytes after the
// stream's end are tolerated; anything else that fails gives null.
async function inflate(bytes, limit) {
  const inflater = new DecompressionStream("deflate");
  const writer = inflater.writable.getWriter();
  writer.write(bytes).then(() => writer.close()).catch(() => {});
  const reader = inflater.readable.getReader();
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > limit) {
        await reader.cancel().catch(() => {});
        return null;
      }
      chunks.push(value);
    }
  } catch {
    if (!size) return null; // junk after a complete stream throws only at the end
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) out.set(c, (at += c.length) - c.length);
  return out;
}

// Each embedded file stream in the PDF, as raw bytes plus its filter.
function* embeddedStreams(bytes) {
  // latin1 keeps one character per byte, so string offsets are byte offsets.
  const text = new TextDecoder("latin1").decode(bytes);
  const marker = /\/Type\s*\/EmbeddedFile\b/g;
  let m;
  // A hostile file can hold hundreds of thousands of markers, and each one makes
  // the searches below walk far ahead. Ours is one object, so only the first few
  // markers are looked at: the time is bounded however the file is made.
  let looked = 0;
  while ((m = marker.exec(text))) {
    if (++looked > MAX_MARKERS) return;
    const dictStart = text.lastIndexOf(" obj", m.index);
    const streamAt = text.indexOf("stream", m.index);
    if (streamAt < 0) return;
    const objectEnd = text.indexOf("endobj", m.index);
    if (objectEnd >= 0 && objectEnd < streamAt) continue;
    const dict = text.slice(dictStart < 0 ? m.index : dictStart, streamAt);
    let start = streamAt + "stream".length;
    if (text[start] === "\r") start++;
    if (text[start] === "\n") start++;
    const length = /\/Length\s+(\d+)(?!\s+\d+\s+R)/.exec(dict);
    let end = length ? start + Number(length[1]) : text.indexOf("endstream", start);
    if (end < start || end > bytes.length) end = text.indexOf("endstream", start);
    if (end < 0) return;
    const filter = /\/Filter\s*(\[\s*)?\/(\w+)/.exec(dict)?.[2] ?? null;
    marker.lastIndex = end;
    yield { data: bytes.subarray(start, end), filter };
  }
}

// The backup file's text carried by a Shortlist PDF. Throws a message the
// person can act on when the file isn't a PDF, is too big, or has no data.
export async function sourceFromPdf(input) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (!isPdf(bytes)) throw new Error("That file isn't a PDF.");
  if (bytes.length > MAX_PDF_BYTES) throw new Error("That PDF is too large to be a Shortlist resume.");
  for (const { data, filter } of embeddedStreams(bytes)) {
    let raw;
    if (filter === null) raw = data.length <= MAX_SOURCE_BYTES ? data : null;
    else if (filter === "FlateDecode") raw = await inflate(data, MAX_SOURCE_BYTES);
    else continue;
    if (!raw) continue;
    const text = new TextDecoder().decode(raw);
    try {
      const data = JSON.parse(text.replace(/^﻿/, ""));
      if (data && data.format === BACKUP_FORMAT) return text;
    } catch {
      // not ours: keep looking
    }
  }
  throw new Error(NO_SOURCE_MESSAGE);
}
