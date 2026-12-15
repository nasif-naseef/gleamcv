# Templates, separate from modes (2026-12-15)

Decision: Nasif asked for templates "separate from modes and few templates curated to each mode". This replaces the earlier rule in the competitor scan of "no theme gallery by design": the gallery stays small and curated, never a marketplace.

What changed:
- `app/src/resume/templates.js` owns the printed look and layout: `card` (Soft card), `rail` (Label rail), `columns` (Two columns, with the side-column sections). Modes no longer carry `layout` or `side`.
- `theme.template` is `auto` or a template id. `auto` prints the mode's first recommended template, so every resume saved before this prints exactly as before.
- Each mode recommends templates in order (`MODE_TEMPLATES`); the theme panel lists them in that order, with "Follow the mode" first.
- Page breaks, the Layout fact, the mode switch's notes, the ATS layout note and the format guide read the template, not the mode.
- The engine's real-PDF tests print each mode with another mode's template, so preview and PDF page counts are checked off the defaults too.

Next: new templates are dealt with the Impeccable concept seed from agentwork-fe 1.0.175, shown to Nasif as mockups, and only the ones he picks are built and added to the recommended lists.
