# Changelog

What changed in Shortlist and `shortlist-resume`, newest first. The reasons behind each change are in `docs/plans/`.

## Unreleased

### Web app
- Page language: Italian, with the translated levels for the languages section.
- Right-to-left page languages: Arabic, Hebrew and Persian. The printed resume and cover letter mirror in every template (dir="rtl"), with dates, emails, phone numbers and links kept left to right; Noto Sans Arabic and Noto Sans Hebrew are bundled and used for those scripts after the chosen font. Editor fields follow the direction of what you type. The strings need a native speaker's review.
- JSON Resume: import (through the normal file picker) and "Save as JSON Resume".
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
- `validate` and `format` accept the page languages `ar`, `he` and `fa`.
- `fit` / `fit_to_pages`: tightens spacing, margins and text size, never the words, to reach a page target.
- `match` / `match_job_ad`: which names and repeated words in a job ad the resume has or lacks.
- `export`: the resume as a JSON Resume file. Backups and JSON Resume files are both accepted everywhere a resume file is.
- `ats-check` also warns about: a link whose address isn't in the PDF text, weak colours, a long word split across lines, a date with no four-digit year, and anything printed above the name.
- `compare` and `text` refuse a PDF with no text layer (a scan) instead of reporting a false match.
- `open` no longer crashes on a malformed URL, and answers only requests addressed to `127.0.0.1` or `localhost` (DNS rebinding).
- `render --out`, `fit --out` and `export --out` write only `.pdf` or `.json` files.
- The PDF's title is the person's name.

### Plugin
- `resume-pdf` fits the page before cutting words; `tailor-resume` checks the job ad's terms with `match_job_ad`; `import-resume` reads JSON Resume directly and explains the no-text-layer warning; `track-applications` knows the `ad` field; `translate-resume` includes Italian.
