# Word and plain-text export (2026-12-15)

Some application forms want a Word file or pasted text instead of a PDF. Shortlist now exports both, from the editor and from the engine.

## Decisions

- **One converter, shared.** `app/src/resume/plaintext.js` turns a resume into a plain document (header, contacts, sections in print order, page-language headings). Plain text and Word are both built from it, and the engine gets it through `engine/scripts/model-entry.js`, like the rest of the model. Why: the app, the CLI and the MCP tool give the same content.
- **Follows the printed page, not the editor.** Hidden sections stay out, a custom order or the mode's order decides the sequence, earlier roles print as their own entries with the company, "Present" and language levels are translated. Why: these are copies of the PDF in another format.
- **One column, always.** Word gets real heading styles (Title, Heading 1 for sections, Heading 2 for entries) and real bullet lists, in the theme's font and primary colour. Two-column templates, photos and icons are left out. Why: Word files are mostly read by parsers and recruiters' tools; a one-column file with real styles reads cleanly and stays editable.
- **Links stay visible.** In plain text, `[text](url)` becomes `text (url)` and a project's link is written after its name. Why: pasted text can't be clicked.
- **`docx` (MIT) is the one new dependency**, passed into `docx.js` rather than imported there. The app loads it with `import()` only on "Save as Word", so the main bundle doesn't grow (it builds into its own chunk); the engine uses its own copy.
- **Paper:** A4, or Letter when `theme.paper` is `"letter"` (for when page size lands).
- **CLI safety:** `export` writes each format only to its own extension (`.json`, `.txt`, `.docx`), as `checkOut` already did for JSON. Without `--format`, the format follows `--out`'s extension. Word needs `--out` (no binary on stdout).
- **Import stays out of scope.** Reading Word files would need a parser for an open-ended format; export is generation only.
