# Looks: decisions

Package B of the redesign (the parts that templates are made of). How to use it is in `app/src/looks/README.md`. This file keeps the reasons.

## Decisions

- **Templates are records, drawn by parts.** A record names one part of six kinds (head, body, section, entry, tags, bullet); the parts are CSS switched by `data-*` on the page root. This keeps 108 templates cheap to add and makes "no two look alike" a check on data. The old 12 layouts and 96 variations stay as they were (`legacy: true`, left out of `GALLERY_IDS`).
- **The old heading-font attribute was renamed.** Worlds used `data-head` for their second font; parts use `data-head` for the head part. The old one is now `data-headfont` (CSS and `attrs.js` only; nothing is stored under either name).
- **Static faces only.** Variable fonts print as Type 3 glyphs. 17 static @fontsource faces, each with its licence. They load only when a page uses them.
- **Chrome writes no space characters into a PDF.** Every PDF from Chrome has gaps where spaces were, so text tools fuse words when the gap is under about 0.2em ("MayaOkafor"). New templates add `word-spacing` so every gap is at least 0.27em, from each face's measured space. This is not the font type: several static faces fuse too. Old templates are not changed (audit page-6), because wider word gaps would change what they print.
- **Faces the old templates also load keep only their loaded weights.** An extra weight of IBM Plex Serif changed the old templates' bold from 600 to 700 and moved their pixels. The legacy proof caught it. Plex Serif has 400 and 600 and no italic; Plex Sans and Atkinson were already complete.
- **The boxed section is drawn with background lines.** A heading pulled over a border with a negative margin could be left alone at the foot of a page (audit page-2, found again in the print check). The heading is now in the normal flow and the box is four background gradients.
- **The rail body has no "avoid" breaks on its headings.** The name and the content of a rail section are items of one grid row, and `break-after: avoid` or `break-before: avoid` on a grid item applies to the whole row. With it on every section the page had no place left to break and moved everything under the head to page 2, so page 1 held only the head (Quiet and Headline, a resume a few lines over a page). The page count and every other check still passed; only the new "gap at the foot" check saw it. The old templates are not affected in the checks run (1 in 36 just-tipped resumes on the older `columns` layout shows the same gap; not changed here).
- **Positioned text is never used.** It changes the order of the text in the PDF. Marks are `::before` or `::after` with empty content.
- **Entries without a title** print under their company, course, organisation or subtitle (page, text, Word, JSON Resume); a card with no text anywhere is skipped. One module (`resume/entries.js`) decides, so the four paths agree.
- **A bullet's minus sign stays** (`-30%`). One helper (`resume/bullets.js`) strips a marker only when a space follows it.
- **Rail and Classic print as typed.** The forced capitals on the role and the name are gone, tracking is smaller. This is the one intended change to old output.
- **Fit to page** tries spacing, then margins, then text size, mildest first, and asks the preview's own pagination how many pages result. Text never goes under 9.5pt, so "small" (0.93) needs a template at 13.7px or more; the older templates never shrink. Looks at 13.4px stop at margins.
- **Measuring pages waits for a pause in typing** (150ms). Resizing the pane and loading a font still measure at once.
- **New resumes start on their audience's template** (student: Band, professional: Quiet, developer: Margin; `templates.js`). A resume saved with `auto` still means what it did. Changing the audience moves a resume that is on its audience's own template and leaves any other alone. Both use `resume/styles.js`.

## Not done, on purpose

- Old templates still print with no space glyphs in the PDF text.
- The gallery list screen and the template picker are package E's. They should use `GALLERY_IDS` and `TEMPLATES[id].look`.
- The engine's `ats-check` still keeps only entries with a title when it works out what the page should say. It never reports an entry missing that is not printed, so nothing breaks, but it will not check a title-less entry.
