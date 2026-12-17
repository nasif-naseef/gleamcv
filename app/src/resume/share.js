// Share a resume by link, with no server. The resume travels in the URL
// fragment (#r=...), which browsers never send to a server. Format:
//   "1" + base64url(deflate-raw(JSON))   when CompressionStream can deflate
//   "0" + base64url(UTF-8 JSON)           the fallback, longer but plain
//   "2" + base64url(...)                  only in QR codes: what differs from a blank resume (see qrLink)
// A QR code carries its payload as digits after #q=.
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

// The fewer characters a QR code holds, the larger and calmer its squares, so a code spells the same resume shorter:
//   - only what differs from a blank resume (QR_BASE) is written, as [difference, name];
//   - it is compressed against a list of words both sides know (QR_WORDS);
//   - the bytes are written as one long number, because a QR code packs digits tighter than letters.
// `deflate` is fflate's deflateSync: the browser's own compressor takes no word list. Reading needs no library.
export const QR_PARAM = "q";
// The most digits a QR code can hold; a longer number is not one of ours.
export const QR_MAX_DIGITS = 7089;

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const trimmed = (v) => (Array.isArray(v) ? v.map(trimmed) : isObject(v) ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== "").map(([k, x]) => [k, trimmed(x)])) : v);
function difference(value, base) {
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    if (same(v, base[k])) continue;
    out[k] = isObject(v) && isObject(base[k]) ? difference(v, base[k]) : trimmed(v);
  }
  return out;
}
function restored(diff, base) {
  const out = { ...base };
  // Only names the blank resume has, so a crafted code cannot set anything else.
  for (const k of Object.keys(base)) if (Object.hasOwn(diff, k)) out[k] = isObject(diff[k]) && isObject(base[k]) && k !== "styles" ? restored(diff[k], base[k]) : diff[k];
  return out;
}

export async function qrLink(link, deflate) {
  const [base, hash] = String(link).split("#");
  let payload = readShareHash(hash) ?? "";
  const { resume, name } = await decodeShare(payload);
  const { QR_BASE, QR_WORDS } = await import("./qrBase");
  const diff = difference(resume, QR_BASE);
  // A field this way of writing cannot carry exactly falls back to the link's own payload.
  if (same(normalizeResume(restored(JSON.parse(JSON.stringify(diff)), QR_BASE)), resume)) {
    const text = new TextEncoder();
    const short = "2" + toBase64Url(deflate(text.encode(JSON.stringify(name ? [diff, name] : [diff])), { level: 9, dictionary: text.encode(QR_WORDS) }));
    if (short.length < payload.length) payload = short;
  }
  const hex = [payload.charCodeAt(0), ...fromBase64Url(payload.slice(1))].map((b) => b.toString(16).padStart(2, "0")).join("");
  return { head: `${base}#${QR_PARAM}=`, digits: BigInt(`0x${hex}`).toString() };
}

// The bytes of a kind "2" payload back to a backup. The word list goes in front as an uncompressed block, which is
// how the browser's own decompressor can be given one.
async function readShort(bytes) {
  const { QR_BASE, QR_WORDS } = await import("./qrBase");
  const words = new TextEncoder().encode(QR_WORDS);
  const n = words.length;
  const all = new Uint8Array(5 + n + bytes.length);
  all.set([0, n & 255, n >> 8, ~n & 255, (~n >> 8) & 255]);
  all.set(words, 5);
  all.set(bytes, 5 + n);
  const json = (await collect(through(all, new DecompressionStream("deflate-raw")), SHARE_MAX_JSON)).subarray(n);
  const data = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(json));
  if (!Array.isArray(data) || !isObject(data[0])) throw new Error("not a resume");
  return { format: BACKUP_FORMAT, version: 1, name: data[1], resume: restored(data[0], QR_BASE) };
}

function fromDigits(digits) {
  if (!/^[0-9]+$/.test(digits) || digits.length > QR_MAX_DIGITS) return "";
  const hex = BigInt(digits).toString(16);
  const bytes = Uint8Array.from((hex.length % 2 ? `0${hex}` : hex).match(/../g), (h) => Number.parseInt(h, 16));
  return String.fromCharCode(bytes[0]) + toBase64Url(bytes.subarray(1));
}

// The payload in a location hash ("#r=...", or "#q=..." from a QR code), or null when it isn't a share link.
export function readShareHash(hash) {
  const match = /^#?([rq])=(.*)$/s.exec(typeof hash === "string" ? hash : "");
  if (!match) return null;
  return match[1] === QR_PARAM ? fromDigits(match[2]) : match[2];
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
  if (!"012".includes(kind)) throw new ShareError("This share link was made by a newer or different version of GleamCV.");
  let bytes;
  try {
    bytes = fromBase64Url(payload.slice(1));
  } catch (error) {
    throw error instanceof ShareError ? error : new ShareError("This share link is damaged.");
  }
  let data;
  if (kind !== "0") {
    if (!canStream("DecompressionStream")) throw new ShareError("This browser can't open compressed share links. Try a current Chrome, Edge, Firefox or Safari.");
    try {
      if (kind === "2") data = await readShort(bytes);
      else bytes = await collect(through(bytes, new DecompressionStream("deflate-raw")), SHARE_MAX_JSON);
    } catch (error) {
      throw error instanceof ShareError ? error : new ShareError("This share link is damaged or cut short.");
    }
  } else if (bytes.length > SHARE_MAX_JSON) throw new ShareError("This share link is too large to open.");
  try {
    data ??= JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    throw new ShareError("This share link is damaged: it doesn't hold a resume.");
  }
  if (!isObject(data)) throw new ShareError("This share link doesn't hold a resume.");
  const wrapped = data.format === BACKUP_FORMAT || LEGACY_BACKUP_FORMATS.includes(data.format);
  const resume = normalizeResume(wrapped ? data.resume : data);
  if (isResumeEmpty(resume)) throw new ShareError("This share link has no resume content in it.");
  return { resume, dropped: droppedItems(wrapped ? data.resume : data, resume), name: wrapped && typeof data.name === "string" ? data.name.slice(0, 200) : "" };
}
