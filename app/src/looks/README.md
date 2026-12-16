# Templates

A template is a record: a name, six parts picked from a catalogue, three font pairs, six colour pairs and a little spacing. The parts are CSS in `parts/`, switched by `data-*` attributes on the page root. You draw a template by choosing parts, not by writing a stylesheet. The twelve layouts and 96 variations from before are legacy: they keep their ids and print exactly as they did, and nothing here touches them.

## Add a template

1. Copy `first/quiet.js` to `safe/`, `middle/` or `daring/` and name the file by the template's id.
2. Fill in the record (below). Add it to that folder's `index.js`.
3. `npm test` checks the record. It names what is wrong in plain words.
4. `npm run looks:sheet -- --ids <id> --out <folder>` and look at the pictures.
5. `npm run looks:print -- --ids <id>` prints it on A4 and Letter with every person and hard case.
6. `npm run looks:fit -- --ids <id>` and `npm run looks:alike -- --ids <id>` last.

The record: `id` (kebab-case), `name`, `tier`, `fits` (one to four of `FITS` in `parts.js`), `summary` (one sentence, no dashes), `head`, `body`, `section`, `entry`, `tags`, `bullet`, `pairs` (three `[heading face, body face]`, three different body faces, because the body face is what is saved), `colours` (six `[primary, accent]`), `size` (px, 12 to 15), optional `spacing`, `margins` and `css`.

`css` is a finish: a few rules for this template alone, wrapped in `.resume--look[data-look="id"]`. It is linted: logical properties only, no `!important`, no remote `url()`, no `position` except on pseudo-elements, only bundled fonts, no `text-transform` on typed text, tracking at most 0.08em. Use it for a size or a gap, not to redraw a part.

## The parts

Draw any of them on a plain page with `npm run looks:sheet -- --part <kind>=<id>` (or `=all`). Add `--out <folder>`.

- **head** (14): plain, centred, band, headline, split, photo-start, tint, name-rail, lead-line, compact, aligned, underbar, rules, bar.
- **body** (6): one, rail, side-end, side-start, tint, split.
- **section** (10): plain, rule-above, rule-under, lined, run-in, caps, bar, tab, big, box.
- **entry** (10): stack, dates-start, route, inline, date-under, outlined, rule, compact-row, narrow-left, indent.
- **tags** (8): run, dots, tinted, outline, columns, list, ruled, mono.
- **bullet** (6): dash, dot, square, chevron, diamond, plain.

`parts.js` holds a sentence for each and the pairs that do not work together (`INCOMPATIBLE`): a tinted or split body needs a narrow head, the rail body cannot have lined sections, and so on. The record check names the clash.

## What keeps a template safe to print

- **Text order.** The page reads head, main column, side column. A part may move things on the page but never the order of the text. The bodies `tint` and `split` put the head inside the main column for this.
- **Nothing positioned that holds text.** `position: absolute` moves the text in the PDF. Marks are `::before` or `::after` with empty `content: ""`; pseudo-element text would print.
- **Real spaces.** Chrome writes no space characters into a PDF, only gaps. Each face's gap is measured in `faces.js` and `word-spacing` raises it to 0.27em, so text tools read words, not "MayaOkafor". New faces need a measured `space`.
- **Type.** Static faces only (17 of them in `faces.js`, each with a licence in `app/src/fonts`). A weight the face lacks falls back to the nearest one. IBM Plex Sans, IBM Plex Serif and Atkinson keep the weights the old templates load, so the old ones print as before. Body text is never under 9.5pt.
- **Colour.** Primary text 4.5:1 on paper, accent marks 3:1, and the same on any tint, band or tab the template uses (`contrast.js`). The six pairs are all checked.
- **Pagination.** A heading is never alone at the foot of a page, an entry does not split, a page does not stop far short of its foot while more follows, and the preview counts the same pages as the PDF. In the rail body a name sits beside its content in a grid row, so it has no `break-after: avoid` (on a grid item that means "avoid a break after the whole row" and the page then has nowhere to break).

Avoid: pills, skill bars or stars, an icon on every contact line, a full page of colour, everything centred, and capitals with tracking as the only idea.

## Tiers

- **Safe**: one column or a quiet side column, plain parts, colour only in text and rules. Any career, any employer, any printer.
- **Middle**: one clear idea, such as a tinted column, a band, a rail or a route. Still calm.
- **Daring**: a strong idea, such as very large type, heavy colour or an unusual structure. It still passes every check.

## Commands

All run from the repository root and need Chrome or Chromium (`SHORTLIST_CHROME=/path` if it is not found). Options: `--ids a,b`, `--tier safe`, `--paper a4|letter`.

- `npm test`: records, parts, contrast, look-alikes by parts, fit, the print-check logic.
- `npm run looks:sheet`: pictures of page one, with four people, and every page of the long one.
- `npm run looks:print`: the print check (overlap, margins, lone heading, blank page, a gap at the foot, order, spaces, page count). `--quick` (four people), `--part section=all`, `--json report.json`. Exit 1 on a problem.
- `npm run looks:fit`: pads a resume until it spills onto a second page and checks `fitToPage` and the printed page count.
- `npm run looks:alike`: closest pairs by picture. `--top 15`, `--min 12`.
- `npm run looks:faces`: rewrites `app/src/fonts/looks.css` from `faces.js`. `--check` fails if it is stale.
- `npm run looks:legacy -- --before <built old app> --after build --out <folder>`: prints the old templates with both builds and compares text and pixels.

## Code

`record.js` (the record and its check), `parts.js` (catalogue), `attrs.js` (page root attributes), `scope.js` (finish css), `faces.js`, `contrast.js`, `fit.js` and `measure.jsx` (fit to page), `first/` (the first six), `tools/` (never shipped).
