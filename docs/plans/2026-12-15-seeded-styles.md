# Style ideas from a seed

> Replaced the same day by a hand of five whole looks (dealt, pick, two challengers, the usual) with
> plain, safer and bolder re-rolls, a plain-words steer and take-with-a-change: see `app/src/resume/deal.js`.


Date: 2026-12-15. Asked by Nasif: "making custom template palette etc from seeds and reroll".

## What it is

A seed (plain words, like `calm-harbour-12`) deals three style cards. Each card is a whole look: a
template, a heading and accent colour, a font, text size, spacing, margins and header alignment, with
a short label ("Lagoon Timetable") and a one-line thesis. The person can deal again, steer the next
hand with nudges, and use one. The same seed, round and nudges always deal the same cards, in the
editor and through the engine, so a seed can be shared or handed to an agent.

Modelled on Impeccable's concept seed: deal a hand, re-roll without repeating what was shown, nudge,
then lock one in.

## Decisions

- **Pure and shared.** `app/src/resume/seed.js` does the dealing with a seeded PRNG (FNV-1a into
  mulberry32). The engine bundles it into `dist/model.js`, so `deal_styles` deals the editor's hand.
- **Always printable.** Templates and fonts come from the existing lists. Colours are built in HSL
  around one accent hue, then darkened with `legible()` until they pass the editor's own contrast
  minimums on white (4.5 for headings, 3 for accents).
- **Colour schemes.** The heading colour relates to the accent: same hue, a neighbour, or across the
  wheel. Warmer and cooler keep it close, so the whole look leans that way.
- **Re-roll.** A card's code hashes its template and colours. Dealing again passes the codes already
  shown, and no card repeats. Changing a nudge also deals a fresh hand.
- **Nudges are filters.** quieter/bolder (saturation, template weight), denser/airier (spacing,
  margins, size), warmer/cooler (hue ranges), serif/sans (font), one-column/two-column (layout).
  A later nudge replaces its opposite.
- **Mode aware.** The mode's recommended templates are dealt about three times as often.
- **Applying builds on per-template looks.** `applyCard` switches to the card's template (bringing
  its look and any saved changes) and then sets the card's colours, font and spacing as the person's
  changes to that template. "Reset to X's look" undoes it, and other templates are untouched.
- **No seed stored in the file.** The theme already holds the result; a seed is only how it was found.

## Where

- Editor: a "Style ideas" section at the top of the template gallery (seed field, Deal again,
  New seed, nudge toggles, three live thumbnails, "Use this style").
- Engine and agents: MCP tools `deal_styles` (read-only) and `apply_style` (writes the theme into
  a file, or returns the restyled resume). The shortlist skill and format guide say when to use them.

## Later

- A live preview of a dealt hand inside Claude Desktop (an MCP App), so an agent can show the cards.
- Saving favourite seeds.
