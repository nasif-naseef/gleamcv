import { defineLook } from "../record";

export default defineLook({
  id: "tile",
  name: "Tile",
  tier: "daring",
  fits: ["creative", "tech", "first-job"],
  summary: "Every section is a box with its name on the edge, laid out like a grid of tiles; neat and graphic.",
  head: "underbar",
  body: "one",
  section: "box",
  entry: "dates-start",
  tags: "outline",
  bullet: "dash",
  pairs: [
    ["Space Grotesk", "Instrument Sans"],
    ["Mona Sans", "Work Sans"],
    ["Archivo", "Atkinson Hyperlegible"],
  ],
  colours: [
    ["#161a22", "#e0451f"],
    ["#10283d", "#0f7bbd"],
    ["#2c1634", "#b0309e"],
    ["#143222", "#1a8a4a"],
    ["#2e2208", "#b87400"],
    ["#1d1d3a", "#5a52d9"],
  ],
  size: 13.7,
  css: `--l-ent: 4px; --l-sec: 8px; line-height: 1.3; --l-bul: 2px; --l-hd: 5px; --l-pad: 52px;
  --l-box: linear-gradient(var(--l-ink), var(--l-ink));
  .r-name { font-size: calc(36px * var(--l-nm)); font-weight: 700; }
  .r-ident::after { inline-size: 100%; block-size: 8px; }
  .r-heading { font-size: 16px; background: var(--r-primary); color: #fff; padding: 2px 8px; margin-inline-start: -8px; }
  .r-section { padding-inline: 14px; padding-block-end: 4px; }
  .r-item-title { color: var(--r-primary); }`,
});
