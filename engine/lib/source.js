// The resume's backup file, carried inside the PDFs the engine prints, so the
// PDF opens again as an editable resume (the web app's Open file, or any
// command here that takes a resume file). It is a standard PDF attachment
// (/EmbeddedFiles, AFRelationship /Source); the printed page and the text an
// ATS reads are unchanged. Browser prints can't attach files, so only the
// engine's PDFs have it. It holds only what that PDF shows (shown.js in the app's resume folder). Opt out with --no-source (CLI) or source: false.
import { AFRelationship, PDFDocument } from "pdf-lib";
import { BACKUP_FORMAT, SOURCE_NAME, shownResume, sourceFromPdf } from "../dist/model.js";

export { SOURCE_NAME, sourceFromPdf };

// The backup file's text, as the editor's Save file writes it.
export const backupText = (resume, name = "") =>
  JSON.stringify({ format: BACKUP_FORMAT, version: 1, exportedAt: new Date().toISOString(), name, resume }, null, 2) + "\n";

// The PDF with the backup attached. The page content is copied as is. The backup holds only
// what this document shows (`doc` is "resume" or "letter"): no hidden section, no letter
// inside a resume or resume inside a letter, no photo set to hidden.
export async function attachSource(pdf, resume, { name = "", doc: which = "resume" } = {}) {
  const doc = await PDFDocument.load(pdf, { updateMetadata: false });
  const now = new Date();
  await doc.attach(new TextEncoder().encode(backupText(shownResume(resume, which), name)), SOURCE_NAME, {
    mimeType: "application/json",
    description: "The GleamCV resume this PDF was printed from. Open it in GleamCV to edit.",
    creationDate: now,
    modificationDate: now,
    afRelationship: AFRelationship.Source,
  });
  return Buffer.from(await doc.save({ updateFieldAppearances: false }));
}
