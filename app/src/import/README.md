# The import reader

A file goes through three steps. A reader (`readPdf.js`, `readDocx.js`, `readText.js`, `readLinkedin.js`) turns it into
lines. `understand.js` joins wrapped lines, finds where each part starts, groups the lines under it into blocks and reads
each block (`entries.js`, `skills.js`, `contact.js`). `apply.js` puts the parts the person confirms into a resume.

## Where a part starts: the recogniser stack

`recognisers/index.js` holds `STACK`, the recognisers asked about each line, newest and most particular first:

1. `known.js`: a heading from the tables in `headings/`, one module per language.
2. `styled.js`: a short line in the document's heading style, in a column where a known heading was seen.
3. `loud.js`: a short line in capitals or bigger type, in the same kind of column.

Each one is `{ name, isPart(lines, i, { seen, bodySize }) }`. It looks at line `i` and its neighbours and answers
`{ id, langs }` for a part we know (`id` is one of `TITLES` in `parts.js`, `langs` may be empty), `{ custom: true }`
for a part of the person's own named by the line, or `null`. The first answer wins. `seen` holds the columns where a
known part has started; `bodySize` is the size of the body text. Bullets, lines in more than one part and lines over 60
characters are never asked.

## Adding a recogniser

For a new source whose headings or layout the stack misreads (another export format, a site's own PDF):

1. Write `recognisers/<name>.js` exporting `{ name, isPart }`. Keep it to what tells that source apart, so it answers
   `null` for everything else.
2. Put it at the top of `STACK`. The order is the contract: `stack.test.js` checks it, so change that test with it.
3. Add `recognisers/<name>.test.js` with lines it should and should not take (`lines.js` makes a line).
4. Add a fixture of the source to `fixtures/catalogue.js` with a floor in `proof.test.js`, so the whole read is
   scored and stays scored.

The other recognisers, and every other fixture, should not change. If one does, the new recogniser is taking lines it
should leave.

## Adding a language

1. Write `headings/<lang>.js` like `headings/en.js`: for each part, the phrases that start it (case and accents do not
   matter).
2. Add it at the end of `TABLES` in `headings.js`. Its code joins `LANGUAGES`, so the page language can be set from it.
3. Add a fixture in that language to the proof set (`fixtures/content.js` has the headings each language's fixtures
   use). `recognisers/known.test.js` already checks every phrase of every table.

A phrase that two parts list belongs to the part that comes first in `PARTS` in `headings.js`; a phrase two languages
list for the same part counts as both when the language is voted.
