# Changelog

What changed in Shortlist and `shortlist-resume`, newest first. The reasons behind each change are in `docs/plans/`.

## Unreleased

### Web app
- Page language: Italian, with the translated levels for the languages section.
- JSON Resume: import (through the normal file picker) and "Save as JSON Resume".
- Share by link: "Share by link" in the resume switcher packs the resume into the link's `#r=` fragment (deflate-compressed where the browser can), so nothing is uploaded. It shows the link's length, a QR code (PNG or SVG), warns that anyone with the link can read it, leaves the photo out by default and refuses links over 8,000 characters. Opening a link shows the printed page read-only, with Print and "Make a copy to edit", which adds it as a new resume.
- Undo for deleting an entry, an application or a whole resume.
- Applications: a job-ad text box with a keyword match against the resume; "Save as spreadsheet (CSV)" with formula-safe cells.
- A warning when a custom colour is hard to read on white, with a button that darkens it. The theme panel stays on screen on phones.
- Very long words (a long URL, a pasted token) wrap inside their column instead of overflowing.
- The preview pane can be reached and scrolled with the keyboard.
- Each bullet carries an invisible real "•" in the PDF's text layer, so parsers can tell where one bullet ends. The printed page is pixel-identical.

### Security
- Links in a loaded resume open only if they are http, https, mailto or tel; a `javascript:` link in a file someone sent is shown as plain text.
- Share links are untrusted input: capped at 200,000 characters before decoding and 1 MB once inflated, then normalised like any import; nothing is stored unless the reader makes a copy.
- Files that start with a byte-order mark (Notepad, PowerShell) import.

### Engine, CLI and MCP (`shortlist-resume`)
- `fit` / `fit_to_pages`: tightens spacing, margins and text size, never the words, to reach a page target.
- `match` / `match_job_ad`: which names and repeated words in a job ad the resume has or lacks.
- `share` / `share_link`: a read-only share link for a resume file, made by the same encoder as the editor (`--photo` to include the photo; `safe` is false past 8,000 characters).
- `export`: the resume as a JSON Resume file. Backups and JSON Resume files are both accepted everywhere a resume file is.
- `ats-check` also warns about: a link whose address isn't in the PDF text, weak colours, a long word split across lines, a date with no four-digit year, and anything printed above the name.
- `compare` and `text` refuse a PDF with no text layer (a scan) instead of reporting a false match.
- `open` no longer crashes on a malformed URL, and answers only requests addressed to `127.0.0.1` or `localhost` (DNS rebinding).
- `render --out`, `fit --out` and `export --out` write only `.pdf` or `.json` files.
- The PDF's title is the person's name.

### Plugin
- `resume-pdf` offers a share link (`share_link`) when the user wants to send the resume to someone to read.
- `resume-pdf` fits the page before cutting words; `tailor-resume` checks the job ad's terms with `match_job_ad`; `import-resume` reads JSON Resume directly and explains the no-text-layer warning; `track-applications` knows the `ad` field; `translate-resume` includes Italian.
