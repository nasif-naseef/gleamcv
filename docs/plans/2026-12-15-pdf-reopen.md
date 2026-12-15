# PDFs that open again (2026-12-15)

Goal: a PDF printed by the engine turns back into the editable resume, losslessly, in the web app's Open file and in every CLI/MCP command that takes a resume file.

## Decision log

- **Carry the backup file, not a re-import.** `render` attaches the same backup the editor's Save file writes (`{format: "shortlist", version: 1, exportedAt, name, resume}`) as a standard PDF attachment: `/EmbeddedFiles`, file name `shortlist-resume.json`, `/AFRelationship /Source` (PDF/A-3 style, listed in the catalog's `/AF`). Reading back goes through `parseBackup` / `parseResumeText`, so the normaliser is the only judge of what is valid. No text is ever read out of the page: that would be import, which needs AI.
- **pdf-lib in the engine only** (MIT, no native code) to attach after Chrome prints. The page objects are copied as they are, so the page and the ATS text layer are unchanged (tested: same extracted text with and without).
- **A small reader instead of pdf.js in the app.** The app had no pdf.js. `app/src/resume/pdfSource.js` (about 1 kB gzipped, lazy-loaded only when a PDF is picked) finds `/Type /EmbeddedFile` streams, inflates FlateDecode with the browser's `DecompressionStream`, and accepts only JSON whose `format` is `shortlist`. Embedded file streams are never inside object streams, so a byte scan is enough. The engine uses the same module (through `dist/model.js`), so app and CLI agree.
- **Untrusted input.** PDFs over 20 MB are refused before reading; an attachment that inflates past 2 MB is ignored (the inflate stops at the cap). A PDF with no Shortlist attachment gives one clear message pointing to the backup file.
- **Opt-out.** `--no-source` (CLI) and `include_source: false` (`render_pdf`) leave the data out, for people who don't want it travelling inside the file they send. Default on, because a PDF that can't be reopened is the common complaint and the data is the person's own resume, the same content the page prints (plus hidden sections and the cover letter, which is why the opt-out exists).
- **Browser prints can't carry it.** The editor's Download PDF goes through the browser's print dialog, which can't attach files. Documented; the backup file stays the way back for those.
- **Not done:** `fit` writes JSON, not PDFs, so there was nothing to attach there. `export` writes JSON Resume.
