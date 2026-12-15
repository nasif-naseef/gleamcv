# Template styles: each template's own look, with your changes kept per template (2026-12-15)

Nasif: palette, font, size and the rest should belong to each template, with the user able to override them, rather than one global choice applied to every template.

## How it works

- Each template in `templates.js` has a `style`: a palette (by index into `DEFAULT_PALETTE`), a font and any page options that differ from the base look. `styles.js` `templateStyle(id)` fills in the rest. Card, Label rail and Two columns keep the base look, so "auto" prints as it always did.
- The theme's own fields (`primary`, `secondary`, `activeIndex`, `fontFamily`, `size`, `spacing`, `margins`, `align`, `photo`) are always the look that prints. Every reader (preview, PDF, engine, fit, contrast check, agents) is unchanged.
- `theme.styledFor` names the template those fields belong to. When the printed template changes, `restyle` keeps what the person changed from the old template's look in `theme.styles[old]` and puts on the new template's look plus `theme.styles[new]`. It runs on a pick, on a mode change under "auto", and on load (a file edited by hand).
- The Theme panel says the look is the template's own, or lists what was changed ("You changed the font and text size for Classic") with **Reset to Classic's look**. The gallery shows each template in its own look, with the person's changes to it.

## Decisions

- **No migration needed, by design.** A resume saved before this has no `styledFor`, so its look is adopted as its current template's: it prints exactly as before. Only switching templates afterwards brings new looks.
- **A file with no style fields at all wears its template's look.** That is what an agent writes when it sets only `theme.template`. Editor-saved files always carry every field, so this can't catch an old resume.
- **Overrides are stored as differences** from the template's look, so a template's default can be improved later and an untouched template picks it up.
- **The theme fields stay flat** rather than becoming `overrides[template]` read through a resolver: dozens of readers and the file format stay as they are.
- Picks: Timetable navy and red, IBM Plex Sans (timetable signage); Wall label and Classic ink and olive, Source Serif (printed labels and the traditional CV); Steno slate teal, Plex; Ledger saddle, Plex, compact (orderly and dense); Banner periwinkle; Boxed lagoon; Accent claret; Sidebar evergreen.

## Found and fixed on the way

- **The Source Serif option never printed in Source Serif.** The font went into CSS unquoted, and "Source Serif 4 Variable" holds a number, which makes an unquoted `font-family` invalid: browsers dropped it and printed the fallback. `fontStack` now quotes the name and adds a generic family.

## Still missing in the theme system (not in this change)

- US Letter paper (A4 only today), heading and entry styles, per-section colour, line height as its own control. Letter matters most: Nasif's users apply in a mix of regions.
