import { LIMITS } from "./limits.js";
import { ImportError, problems } from "./errors.js";
import { isZip, openZip } from "./zip.js";
import { isLinkedinName, linkedinFromTexts, readLinkedinZip } from "./readLinkedin.js";
import { readDocx } from "./readDocx.js";
import { readPdf } from "./readPdf.js";
import { readText } from "./readText.js";
import { isPdf, sourceFromPdf } from "../resume/pdfSource.js";
import { parseBackup } from "../resume/library.js";

// Picks the reader for what was chosen. `files` is one or more { name, bytes }:
// several only for LinkedIn's separate .csv files. Everything happens in this
// tab; nothing is sent anywhere.
//
// Returns { kind: "backup", resume, name } for a GleamCV backup or one of
// our own PDFs (opened losslessly, as before), or { kind: "pdf" | "docx" | "linkedin", lines, tables, links, pages }.
// Throws an ImportError for anything the person should be told about.
export async function readFiles(files, options = {}) {
  if (!files.length) throw problems.wrongType();
  for (const f of files) if (f.bytes.length > LIMITS.fileBytes) throw problems.tooBig(LIMITS.fileBytes);
  if (files.length > 1 || (/\.csv$/i.test(files[0].name) && isLinkedinName(files[0].name))) return csvFiles(files);
  const { name, bytes } = files[0];
  if (!bytes.length) throw problems.empty();

  if (isPdf(bytes)) {
    // One we printed ourselves carries its backup inside; that opens with nothing lost.
    const source = await sourceFromPdf(bytes).catch(() => null);
    if (source) return backup(source);
    return readPdf(bytes, options.pdf);
  }
  if (isZip(bytes)) {
    const zip = openZip(bytes);
    if (zip.has("word/document.xml")) return readDocx(bytes);
    if (zip.names.some(isLinkedinName)) return readLinkedinZip(bytes);
    throw problems.wrongType(name);
  }
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0) throw problems.oldWord();
  // Text: a backup, a JSON Resume file, or one of LinkedIn's .csv files by itself.
  const head = new TextDecoder("utf-8").decode(bytes.subarray(0, Math.min(bytes.length, 4096))).replace(/^﻿/, "").trimStart();
  if (head.startsWith("{")) return backup(new TextDecoder("utf-8").decode(bytes));
  if (/\.csv$/i.test(name)) return csvFiles(files);
  // A plain text resume: by its name, or by being text all through (a file with no name ending).
  if (/\.(txt|text|md)$/i.test(name) || (!/\.[a-z0-9]{1,5}$/i.test(name) && looksLikeText(bytes))) return readText(new TextDecoder("utf-8").decode(bytes));
  throw problems.wrongType(name);
}

// No control characters and no broken UTF-8: a person's own text, not a picture or a program.
function looksLikeText(bytes) {
  const head = bytes.subarray(0, Math.min(bytes.length, 4096));
  if (head.some((b) => b === 0 || (b < 9) || (b > 13 && b < 32))) return false;
  try {
    new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return true;
  } catch {
    return false;
  }
}

function csvFiles(files) {
  const texts = {};
  for (const f of files) {
    if (!/\.csv$/i.test(f.name)) throw problems.wrongType(f.name);
    texts[f.name] = new TextDecoder("utf-8").decode(f.bytes);
  }
  return linkedinFromTexts(texts);
}

function backup(text) {
  try {
    return { kind: "backup", ...parseBackup(text) };
  } catch (error) {
    throw new ImportError("wrong-type", "That isn't a resume backup.", error.message);
  }
}
