# Brand assets

The Shortlist icon is a short list: three white bars that get shorter, and an orange dot (#ff5a1f) beside the last one for the item you picked, on an ink tile (#111216), the colour of the landing page and the buttons. It replaced the S in December 2026 because it says what the product does and still reads at 16 px on light and dark browser tabs, where the S's dot disappeared.

- `icon.svg`: the icon, 512 viewBox, rounded tile. Same file as `app/public/favicon.svg` and `app/welcome/favicon.svg`.
- `icon-square.svg`: full-bleed square, for the Apple touch icon (iOS rounds the corners itself).
- `icon-maskable.svg`: full-bleed, the bars and dot inside the central 80%, for Android's maskable icon.
- `icon-1024.png`: 1024 px render, for directory submissions.
- `share.html`: the 1200x630 share image (`app/public/welcome/share.jpg`), rendered in Chrome.
- `concepts/`, `iterations/`, `preview.html`: the five first ideas and the refinements for the earlier S; `preview.html` shows each at 64, 32 and 16 px on light and dark.
- `concepts-2026-12/`: the five directions tried for the current icon (S on ink, short list, sheet with a pick, three hands, S with an orange dot).

Exports in `app/public/`: `favicon.svg`, `favicon.ico` (16, 32, 48), `apple-touch-icon.png` (180, opaque), `logo192.png`, `logo512.png`, `maskable-512.png`. They were rendered from the SVGs in Chrome; render them again the same way after changing an SVG.

The app header draws the same bars in each mode's own colours, with the dot always orange (`app/src/component/Header.jsx`).
