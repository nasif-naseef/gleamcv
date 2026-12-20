# Bringing in an old resume: what the proof does and does not show

Written 17 December 2026, after the second reading of the import package.

## What the numbers mean
The proof set (`app/src/import/proof.test.js`) holds 34 fixtures made by the same people who wrote the reader, with invented people and no real files. Its floors catch a regression; they do not measure how well real resumes read. A second reader tried files the builder had not seen (Chrome-printed PDFs, Word templates, two flowing columns, a Polish resume) and found nine real faults. Those are fixed and three fixtures were added to the proof set for them: no bullet marks with a hanging indent, two flowing columns, and a Word table with the headings in the left cell.

## Choices that stay
- Duration suffixes, "(LinkedIn)" labels, table header words and page numbers are formatting and are dropped from a line; nothing else is.
- A "Label:" prefix on a skills line stays in the line.
- Title and company are stacked on the import screen. Side by side cut text off at the panel width.
- A file with no known heading keeps every line under "We weren't sure where this goes", with a note, rather than being guessed into sections. A list of dated jobs with no heading is the one guess made (experience, marked "give it a close look").
- Reopening a half-finished import: a notice at the top of the panel, shown whenever a saved draft exists for the open resume.

## Not covered by an automated test
PDF import through the screen (pdf.js is not wired for jsdom); the screens test uses LinkedIn zips. The PDF path through the screen is checked by hand in Chrome on the built site.

Since 2026-12-19 `browser/import-pdf.test.js` covers it in real Chrome on the built site, desktop and phone: Maya's one-column PDF from the proof set is brought in from the start screen, every step confirmed, and the saved resume checked. Writing it found that the browser tests' local server sent pdf.js's `.mjs` worker as `application/octet-stream`, so Chrome refused it and every PDF read as damaged there; the server now sends `.mjs` as JavaScript, as Cloudflare Pages does.
