# Brand assets

The Shortlist icon is a short list: three bars on a deep teal tile. The middle one has stepped out and is lit, which is what being shortlisted is. It is number 2 ("The picked one") on `designs/window-light/logo-board.html`, drawn again on a 48 grid for the window-light redesign. It replaced the earlier icon (three white bars and an orange dot on an ink tile).

The drawing is on a 48 unit grid, in steps of 3. Each bar is 21 wide and 6 high with 3 between them: the top and bottom bars start at x 9, the lit bar at x 18, and the rows start at y 12, 21 and 30. Because everything is a multiple of 3, at 16 px (a third) and at 32 px every edge falls on a whole pixel, so the bars stay sharp in a browser tab. The tile has a corner radius of 12.

- Colours: the tile runs from `#3f86a6` (top left) through `#12526f` to `#062b3d` (bottom right). The lit bar runs from white to `#a9dcf5`; the other two bars are white at half strength. The small drawing uses a flat `#12526f` tile.
- `icon.svg`: the icon, 48 grid, rounded tile. Same file as `app/public/favicon.svg` and `app/welcome/favicon.svg`.
- `icon-16.svg`: the small drawing for 16 px: flat tile, square-cornered bars, a little brighter. Used for the 16 px entry of `favicon.ico`.
- `icon-square.svg`: full-bleed square, for the Apple touch icon (iOS rounds the corners itself).
- `icon-maskable.svg`: full-bleed, with the bars inside the central 80% that Android keeps, for the maskable icon.
- `icon-1024.png`: 1024 px render, for directory submissions.
- `share.html`: the 1200x630 share image (`app/public/welcome/share.jpg`), rendered in Chrome. It shows `icon.svg`, so render it again to get the new icon into the picture.
- `concepts/`, `iterations/`, `preview.html`: the five first ideas and the refinements for the earlier S; `preview.html` shows each at 64, 32 and 16 px on light and dark.
- `concepts-2026-12/`: the five directions tried for the previous icon.

Exports in `app/public/`: `favicon.svg`, `favicon.ico` (16, 32, 48: the 16 from `icon-16.svg`, the others from `icon.svg`), `apple-touch-icon.png` (180, opaque, from `icon-square.svg`), `logo192.png` and `logo512.png` (from `icon.svg`, transparent corners), `maskable-512.png` (from `icon-maskable.svg`). They were rendered from the SVGs in Chrome (a page that shows the SVG at the size wanted, screenshot with a transparent background); render them again the same way after changing an SVG. The ICO holds PNG images.

In the app the logo is `app/src/ui/Mark.jsx`: the same bars, in the resume's colour (the tile is the accent colour, the bars the text colour on it). The lit bar steps back and in once each time the resume is saved.
