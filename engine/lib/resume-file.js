// Reading and checking resume files. A file is a GleamCV backup
// ({ format: "shortlist", version, name, resume }), a bare resume object, or a
// JSON Resume file (jsonresume.org), which is converted on reading.
// The web app's own normaliser decides what is valid (dist/model.js is built
// from app/src/resume/model.js), so the CLI and the editor never disagree.
import { readFile, stat } from "node:fs/promises";
import { BACKUP_FORMAT, LEGACY_BACKUP_FORMATS, MAX_PDF_BYTES, isPdf, sourceFromPdf, fromJsonResume, isJsonResume, isResumeEmpty, normalizeResume, toJsonResume } from "../dist/model.js";

export class ResumeFileError extends Error {}

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

// Parses the text of a resume file. Returns { resume, name, raw, format }:
// `resume` is normalised (safe to render), `raw` is the resume part as written.
export function parseResumeText(text) {
  let data;
  try {
    data = JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch (error) {
    throw new ResumeFileError(`Not valid JSON: ${error.message}`);
  }
  if (!isObject(data)) throw new ResumeFileError("Not a resume: the file must hold a JSON object.");
  // JSON Resume (jsonresume.org) is converted first; `raw` is the converted
  // resume, so validate reports only what the converter couldn't place.
  if (isJsonResume(data)) {
    const raw = fromJsonResume(data).resume;
    const resume = normalizeResume(raw);
    if (isResumeEmpty(resume)) throw new ResumeFileError("The JSON Resume file has no resume content in it.");
    return { resume, name: "", raw, format: "jsonresume" };
  }
  const wrapped = data.format === BACKUP_FORMAT || LEGACY_BACKUP_FORMATS.includes(data.format);
  if (!wrapped && typeof data.format === "string") {
    throw new ResumeFileError(`Unknown file format "${data.format}". Expected a GleamCV backup or a bare resume.`);
  }
  const raw = wrapped ? data.resume : data;
  const resume = normalizeResume(raw);
  if (isResumeEmpty(resume)) throw new ResumeFileError("The file has no resume content in it.");
  const name = wrapped && typeof data.name === "string" ? data.name : "";
  return { resume, name, raw, format: wrapped ? "backup" : "bare" };
}

// A resume file's text. A PDF the engine printed carries its backup file (see
// source.js), which is read from there; other PDFs are refused. Returns
// { text, pdf }.
export async function readResumeSource(path) {
  let bytes;
  try {
    const { size } = await stat(path);
    if (size > MAX_PDF_BYTES) throw new ResumeFileError(`${path} is too large to be a resume file.`);
    bytes = await readFile(path);
  } catch (error) {
    if (error instanceof ResumeFileError) throw error;
    throw new ResumeFileError(error.code === "ENOENT" ? `No such file: ${path}` : `Can't read ${path}: ${error.message}`);
  }
  if (!isPdf(bytes)) return { text: bytes.toString("utf8"), pdf: false };
  try {
    return { text: await sourceFromPdf(new Uint8Array(bytes)), pdf: true };
  } catch (error) {
    throw new ResumeFileError(error.message);
  }
}

export async function readResumeFile(path) {
  const { text, pdf } = await readResumeSource(path);
  const parsed = parseResumeText(text);
  return pdf ? { ...parsed, format: "pdf" } : parsed;
}

// What normalising did to the file: every value that was dropped or changed.
// Defaults the normaliser fills in are not reported; only what the user wrote.
// A value quoted in the report is shortened past this many characters, so a hostile file of
// over-long fields cannot make a report as large as the file (it all goes to the assistant).
const QUOTE_MAX = 300;
function quote(value) {
  if (value === null || typeof value !== "object") {
    if (typeof value !== "string" || value.length <= QUOTE_MAX) return value;
    return `${value.slice(0, QUOTE_MAX)}... (${value.length} characters in all)`;
  }
  const text = JSON.stringify(value);
  return text.length <= QUOTE_MAX ? value : `${text.slice(0, QUOTE_MAX)}... (${text.length} characters in all)`;
}
export function changes(raw, normalized) {
  const found = [];
  const walk = (value, target, path) => {
    if (Array.isArray(value)) {
      if (!Array.isArray(target)) return found.push({ path, kind: "dropped", from: quote(value) });
      value.forEach((v, i) => walk(v, target[i], `${path}[${i}]`));
    } else if (isObject(value)) {
      if (!isObject(target)) return found.push({ path, kind: "dropped", from: quote(value) });
      for (const [k, v] of Object.entries(value)) walk(v, target[k], path ? `${path}.${k}` : k);
    } else if (target === undefined) {
      found.push({ path, kind: "dropped", from: quote(value) });
    } else if (target !== value) {
      found.push({ path, kind: "changed", from: quote(value), to: quote(target) });
    }
  };
  if (isObject(raw)) walk(raw, normalized, "");
  return found;
}

export async function validateFile(path) {
  const { resume, raw, name, format } = await readResumeFile(path);
  return { ok: true, format, name, person: resume.info.name, mode: resume.mode, changes: changes(raw, resume), resume };
}

// A resume file as JSON Resume (jsonresume.org) text, for other tools. Custom
// sections, the look and the cover letter have no field in that format.
export async function exportJsonResume(path) {
  const { resume } = await readResumeFile(path);
  return JSON.stringify(toJsonResume(resume), null, 2) + "\n";
}
