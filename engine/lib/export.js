// The resume in other formats: JSON Resume (for other tools), plain text (for
// pasting into application forms) and Word (for forms that ask for .docx).
// The converters are the web app's own (plaintext.js, docx.js), so the
// editor's "Save as Word" and this give the same file.
import { writeFile } from "node:fs/promises";
import { checkOut } from "./out.js";
import { docxBuffer, toJsonResume, toPlainText } from "../dist/model.js";

export const EXPORT_FORMATS = ["jsonresume", "text", "docx"];
export const EXTENSIONS = { jsonresume: ".json", text: ".txt", docx: ".docx" };
const NAMES = { jsonresume: "The JSON Resume file", text: "The text file", docx: "The Word file" };

// The format a file name asks for: .docx is Word, .txt text, anything else JSON Resume.
export const formatFor = (out) =>
  Object.entries(EXTENSIONS).find(([, ext]) => String(out ?? "").toLowerCase().endsWith(ext) && ext !== ".json")?.[0] ?? "jsonresume";

// The export as a string (jsonresume, text) or a Buffer (docx).
export async function exportAs(resume, format) {
  if (format === "text") return toPlainText(resume);
  if (format === "docx") return docxBuffer(resume, await import("docx"));
  if (format === "jsonresume") return JSON.stringify(toJsonResume(resume), null, 2) + "\n";
  throw new RangeError(`Unknown export format "${format}". Use one of: ${EXPORT_FORMATS.join(", ")}.`);
}

// Writes the export to `out`, which must have the format's extension.
export async function exportTo(resume, format, out) {
  if (!EXPORT_FORMATS.includes(format)) await exportAs(resume, format); // throws the readable error
  checkOut(out, EXTENSIONS[format], NAMES[format]);
  await writeFile(out, await exportAs(resume, format));
  return { out, format };
}
