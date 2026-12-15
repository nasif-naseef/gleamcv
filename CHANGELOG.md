# Changelog

What changed in Shortlist and `shortlist-resume`, newest first. The reasons behind each change are in `docs/plans/`.

## Unreleased

### Web app
- Page language: Italian, with the translated levels for the languages section.
- JSON Resume: import (through the normal file picker) and "Save as JSON Resume".
- "Save as Word", "Save as text" and "Copy as plain text" in the resume menu, for application forms that want Word or pasted text. One column, in the page language and section order; hidden sections stay out. The Word writer loads only when used.
- Undo for deleting an entry, an application or a whole resume.
- Applications: a job-ad text box with a keyword match against the resume; "Save as spreadsheet (CSV)" with formula-safe cells.
- A warning when a custom colour is hard to read on white, with a button that darkens it. The theme panel stays on screen on phones.
- Very long words (a long URL, a pasted token) wrap inside their column instead of overflowing.
- The preview pane can be reached and scrolled with the keyboard.
- Each bullet carries an invisible real "•" in the PDF's text layer, so parsers can tell where one bullet ends. The printed page is pixel-identical.

### Security
- Links in a loaded resume open only if they are http, https, mailto or tel; a `javascript:` link in a file someone sent is shown as plain text.
- Files that start with a byte-order mark (Notepad, PowerShell) import.

### Engine, CLI and MCP (`shortlist-resume`)
- `fit` / `fit_to_pages`: tightens spacing, margins and text size, never the words, to reach a page target.
- `match` / `match_job_ad`: which names and repeated words in a job ad the resume has or lacks.
- `export --format text|docx` and the `export_resume` MCP tool: plain text and Word, from the same converters as the editor. The format follows `--out`'s extension when `--format` is left out, and each format writes only to its own extension.
- `export`: the resume as a JSON Resume file. Backups and JSON Resume files are both accepted everywhere a resume file is.
- `ats-check` also warns about: a link whose address isn't in the PDF text, weak colours, a long word split across lines, a date with no four-digit year, and anything printed above the name.
- `compare` and `text` refuse a PDF with no text layer (a scan) instead of reporting a false match.
- `open` no longer crashes on a malformed URL, and answers only requests addressed to `127.0.0.1` or `localhost` (DNS rebinding).
- `render --out`, `fit --out` and `export --out` write only `.pdf` or `.json` files.
- The PDF's title is the person's name.

### Plugin
- `resume-pdf` fits the page before cutting words; `tailor-resume` checks the job ad's terms with `match_job_ad`; `import-resume` reads JSON Resume directly and explains the no-text-layer warning; `track-applications` knows the `ad` field; `translate-resume` includes Italian.
