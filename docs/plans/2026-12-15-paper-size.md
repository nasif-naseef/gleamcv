# Paper size: A4 or US Letter

Date: 2026-12-15. Branch `claude/letter-paper`.

## What it is

Each resume prints on A4 (210 × 297 mm) or US Letter (8.5 × 11 in), saved as `theme.paper`
(`"a4"` or `"letter"`) and chosen under Theme > Page > Paper. The preview sheet, its page-break
markers and page count, printing, the cover letter, the template gallery's miniatures, and the
engine's `pages`, `fit` and `render` all follow it. The plugin's description already promised
"A4 or Letter"; now it is true.

## Decisions

- **One table, `app/src/resume/paper.js`.** Sizes at 96 px per inch: A4 794 × 1122.52 px, Letter
  816 × 1056 px, plus the @page keyword and the 12 mm print margin. `Paper.jsx`, `Homepage.jsx`
  (print style, Sheet fact) and the gallery read it, so nothing hard-codes 794 any more. CSS gets the
  size through `--page-w` / `--page-h`, with A4 as the fallback.
- **A page option, A4 first.** `PAGE_OPTIONS.paper = ["a4", "letter"]`: the normaliser keeps a valid
  value and gives every resume saved before this (and every bad value) A4, so nothing that exists
  changes length. The format guide and the validator pick it up from `PAGE_OPTIONS` with no extra code.
- **Not part of a template's look.** Paper is not in `STYLE_KEYS`, so switching templates, dealing a
  style or "Reset to the template's look" never changes it. It is about where the person applies.
- **New resumes follow the browser's locale.** A brand-new resume in the app (first run, "New
  resume") starts on Letter when the first preferred language's region is one where Letter is the
  usual paper (US, CA, MX, PH, PR and a few Latin American countries), else A4. Why: most US and
  Canadian applicants need Letter and would otherwise get an A4 PDF without noticing. Only the first
  language decides, since a German speaker who lists en-US second still prints A4. A copy of a resume
  keeps its paper, Clear all keeps it, and the engine's `emptyResume()` stays A4 so its output does not
  depend on the machine's locale.
- **Printing.** react-to-print gets `pageStyle(paper)`. The app also renders
  `<style>@media print { @page { size: … } }</style>` next to the sheet, after app.css's A4 rule, so the
  browser's own Print and the engine (which prints with `preferCSSPageSize`) use the right size.
- **Engine overrides.** `--paper a4|letter` on `pages`, `fit`, `render`; `paper` on `count_pages`,
  `fit_to_pages`, `render_pdf`, to try the other paper without editing the file. `fit` with an
  override returns `paper` in its theme, so `--out` / `apply` write it with the other options and the
  file prints as fitted. `render` now reports `paper` and `pageSize` (points, read from the PDF), and
  `pages` reports `paper`. `ats-check` keeps the file's paper (not needed for the check).
- **JSON Resume carries no paper.** The format has no field for the look; a JSON Resume import is
  normalised like any file without `theme.paper`, so it starts on A4. Backups round-trip it (tested).

## Not done / to check

- The engine's browser tests (all three modes on both papers, Letter PDF 612 × 792 pt) were written
  but could not run in the worker's sandbox, which has no Chromium and blocks the Playwright download.
  Run `npm run test:engine` before merging.
