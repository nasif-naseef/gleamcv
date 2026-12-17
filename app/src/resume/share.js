// Share a resume by link, with no server. The resume travels in the URL
// fragment (#r=...), which browsers never send to a server. Format:
//   "1" + base64url(deflate-raw(JSON))   when CompressionStream can deflate
//   "0" + base64url(UTF-8 JSON)           the fallback, longer but plain
// The JSON is a GleamCV backup ({format, version, name, resume}) without
// exportedAt. Pure: the editor and the engine (CLI `share`, MCP `share_link`)
// both use this file, so links made by agents open in the app.
// Incoming links are untrusted: size caps before and while decoding, then the
// app's normaliser, which also keeps only safe links.

import { normalizeResume, isResumeEmpty, ENTRY_SECTIONS, TAG_SECTIONS } from "./model";
import { shownResume } from "./shown";
import { BACKUP_FORMAT, LEGACY_BACKUP_FORMATS } from "./library";

export const SHARE_PARAM = "r";
// Links past this length break in some chat apps, mail clients and QR codes
// (a QR code holds at most ~4k characters at low error correction).
export const SHARE_SAFE_LENGTH = 8000;
// Incoming caps: the fragment before decoding, and the JSON once inflated.
export const SHARE_MAX_PAYLOAD = 200_000;
export const SHARE_MAX_JSON = 1_000_000;

export class ShareError extends Error {}

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const canStream = (kind) => {
  try {
    return typeof globalThis[kind] === "function" && Boolean(new globalThis[kind]("deflate-raw"));
  } catch {
    return false;
  }
};

export function toBase64Url(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function fromBase64Url(text) {
  if (!/^[A-Za-z0-9_-]*$/.test(text) || text.length % 4 === 1) throw new ShareError("This share link is damaged: it has characters a link can't hold.");
  const binary = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

// Reads a stream into bytes, stopping (with an error) past `limit` bytes.
export async function collect(stream, limit) {
  const reader = stream.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) {
      reader.cancel().catch(() => {});
      throw new ShareError("This share link is too large to open.");
    }
    chunks.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) (out.set(c, at), (at += c.length));
  return out;
}

export const through = (bytes, transform) =>
  new ReadableStream({
    start(controller) {
      controller.enqueue(bytes);
      controller.close();
    },
  }).pipeThrough(transform);

// The resume (and its name) as the fragment payload. Options: photo (default
// false: photos are large), compress (default: when the platform can), raw
// (encode the object exactly as given; for tests and agents' own payloads).
export async function encodeShare({ resume, name = "" }, { photo = false, compress = true, raw = false } = {}) {
  let payload;
  if (raw) payload = arguments[0];
  else {
    // Only what the shared page shows: no hidden section, no cover letter, no hidden photo.
    const clean = shownResume(normalizeResume(resume), "resume");
    if (!photo) clean.info = { ...clean.info, photourl: "" };
    payload = { format: BACKUP_FORMAT, version: 1, name: typeof name === "string" ? name : "", resume: clean };
  }
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  if (compress && canStream("CompressionStream")) {
    return "1" + toBase64Url(await collect(through(bytes, new CompressionStream("deflate-raw")), Infinity));
  }
  return "0" + toBase64Url(bytes);
}

export const shareLink = (base, payload) => `${String(base).split("#")[0]}#${SHARE_PARAM}=${payload}`;

// The payload in a location hash ("#r=..."), or null when it isn't a share link.
export function readShareHash(hash) {
  const match = /^#?r=(.*)$/s.exec(typeof hash === "string" ? hash : "");
  return match ? match[1] : null;
}

// Payload back to { resume, name }. Throws ShareError with a message for the
// person who opened the link. The resume is normalised (safe to render).
// How many filled-in entries and list items the reader's size limits cut from a link's resume,
// so the page can say the copy is not complete. Blank items never count.
const filled = (item) => (typeof item === "string" ? item.trim() !== "" : isObject(item) && Object.values(item).some((v) => typeof v === "string" && v.trim() !== ""));
export function droppedItems(raw, kept) {
  if (!isObject(raw)) return 0;
  const count = (list) => (Array.isArray(list) ? list.filter(filled).length : 0);
  let lost = 0;
  for (const id of [...ENTRY_SECTIONS, ...TAG_SECTIONS]) lost += Math.max(0, count(raw[id]) - count(kept[id]));
  const rawCustom = Array.isArray(raw.custom) ? raw.custom.filter(isObject) : [];
  lost += Math.max(0, rawCustom.length - (kept.custom ?? []).length);
  for (const c of rawCustom) lost += Math.max(0, count(c.entries) - count((kept.custom ?? []).find((k) => k.id === c.id)?.entries));
  // A field whose lines were cut counts as one item, so the note shows for a link with 10,000 lines in a field.
  const lines = (v) => (typeof v === "string" ? v.trimEnd().split("\n").length : 0);
  const fieldsCut = (rawList, keptList) => {
    if (!Array.isArray(rawList) || !Array.isArray(keptList)) return 0;
    let n = 0;
    rawList.forEach((r, i) => {
      if (isObject(r) && isObject(keptList[i])) for (const k of Object.keys(keptList[i])) if (typeof keptList[i][k] === "string" && lines(r[k]) > lines(keptList[i][k])) n++;
    });
    return n;
  };
  for (const id of ENTRY_SECTIONS) lost += fieldsCut(raw[id], kept[id]);
  // Earlier roles the whole-resume limit cut.
  const roles = (list) => (Array.isArray(list) ? list.reduce((n, e) => n + (isObject(e) && Array.isArray(e.roles) ? e.roles.filter(isObject).length : 0), 0) : 0);
  lost += Math.max(0, roles(raw.experience) - roles(kept.experience));
  for (const c of rawCustom) lost += fieldsCut(c.entries, (kept.custom ?? []).find((k) => k.id === c.id)?.entries);
  if (isObject(raw.letter)) for (const k of Object.keys(kept.letter ?? {})) if (lines(raw.letter[k]) > lines(kept.letter[k])) lost++;
  return lost;
}

export async function decodeShare(payload) {
  if (typeof payload !== "string" || payload.length < 2) throw new ShareError("This share link is empty or cut short.");
  if (payload.length > SHARE_MAX_PAYLOAD) throw new ShareError("This share link is too large to open.");
  const kind = payload[0];
  if (kind !== "0" && kind !== "1") throw new ShareError("This share link was made by a newer or different version of GleamCV.");
  let bytes;
  try {
    bytes = fromBase64Url(payload.slice(1));
  } catch (error) {
    throw error instanceof ShareError ? error : new ShareError("This share link is damaged.");
  }
  if (kind === "1") {
    if (!canStream("DecompressionStream")) throw new ShareError("This browser can't open compressed share links. Try a current Chrome, Edge, Firefox or Safari.");
    try {
      bytes = await collect(through(bytes, new DecompressionStream("deflate-raw")), SHARE_MAX_JSON);
    } catch (error) {
      throw error instanceof ShareError ? error : new ShareError("This share link is damaged or cut short.");
    }
  } else if (bytes.length > SHARE_MAX_JSON) throw new ShareError("This share link is too large to open.");
  let data;
  try {
    data = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    throw new ShareError("This share link is damaged: it doesn't hold a resume.");
  }
  if (!isObject(data)) throw new ShareError("This share link doesn't hold a resume.");
  const wrapped = data.format === BACKUP_FORMAT || LEGACY_BACKUP_FORMATS.includes(data.format);
  const resume = normalizeResume(wrapped ? data.resume : data);
  if (isResumeEmpty(resume)) throw new ShareError("This share link has no resume content in it.");
  return { resume, dropped: droppedItems(wrapped ? data.resume : data, resume), name: wrapped && typeof data.name === "string" ? data.name.slice(0, 200) : "" };
}
