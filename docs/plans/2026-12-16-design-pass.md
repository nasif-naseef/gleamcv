# Design pass, 2026-12-16

Nasif asked for "a complete and deeper design pass on each and every element across the landing page, editor and all", free hand, "go bold". This is the direction contract and the decision log.

## Direction: "Ink, paper and three hands"

Shortlist's brand is the printed page: black ink on white paper, set in a wide, confident grotesk. Colour is not the brand's; colour belongs to the three audience modes. Student brings mint on sage, Professional brings cool greys and hairlines, Developer brings the black band and international orange. The landing page shows that mechanism instead of describing it: as you scroll through the three modes, the page itself changes hands.

- **Ground:** paper white `#ffffff`; the desk under a sheet is a cool press grey `#eceef1`. Never cream.
- **Ink:** `#111216` text and primary buttons (white text, 18:1). Secondary text `#4a4d55` (8.6:1). Rules `#d6d9de`.
- **Accent:** none of the brand's own. The primary action is ink. Mode colours appear only inside a mode's band and in the editor's mode hands.
- **Type:** Archivo (variable, width 62 to 125, SIL OFL, self-hosted from `@fontsource-variable/archivo`). Display at width 112 to 125, weight 600 to 680, tracking -0.02em, size up to 96px. Text at width 100, weight 400, 17px/1.55 on the landing page. No mono, no italics, no tracked caps.
- **Shape:** 4px radius on controls and shots, 0 on bands. Buttons are 48px tall rectangles with 4px corners, not pills.
- **Depth:** sheets and shots sit on the desk with one shadow (`0 1px 2px rgb(17 18 22 / .06), 0 24px 48px -24px rgb(17 18 22 / .28)`). Nothing else has a shadow.
- **Motion:** one authored moment, the hand change: the nav takes the colours of the mode band under it, crossfading 220ms `cubic-bezier(0.23, 1, 0.32, 1)`. Reduced motion keeps the colour change, drops movement. No fade-up on every section.

## The editor

The three mode hands are product truth (PRODUCT.md: the mode "changes the whole look of the tool"), so they stay and get bolder within the same structure. Shared chrome follows the brand: the top bar is decluttered, dialogs share one frame, and the broken states found in the audit are fixed (share dialog icon and link, shared view on phones, the template gallery's wrapped controls and uneven buttons).

## Decision log

- 2026-12-16: the landing page leaves the taste-skill kit (100 KB of shared CSS, dealt palette cool-white-slate, Manrope). A hand-built page is smaller and lets the page change hands per mode, which the kit's section recipes can't express. Free hand from Nasif.
- 2026-12-16: brand accent dropped in favour of ink; colour comes only from the modes, so the mode bands carry the page.
