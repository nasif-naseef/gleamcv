import { defineLook } from "../record";

export default defineLook({
  id: "totem",
  name: "Totem",
  tier: "daring",
  fits: ["creative", "tech"],
  summary: "The name is broken into one word per line and set very large, like a totem pole, beside a small summary.",
  head: "name-rail",
  body: "side-start",
  section: "caps",
  entry: "date-under",
  tags: "run",
  bullet: "square",
  pairs: [
    ["Barlow Condensed", "Work Sans"],
    ["Mona Sans", "Instrument Sans"],
    ["Archivo", "Source Serif 4"],
  ],
  colours: [
    ["#17213a", "#2166d0"],
    ["#10302b", "#0f8a73"],
    ["#34163a", "#a82fa8"],
    ["#3a1c14", "#c8420a"],
    ["#2a2a12", "#8a7a00"],
    ["#1c1c24", "#d03050"],
  ],
  size: 13.7,
  css: `--l-pad: 52px;
  --l-rail: 290px;
  --l-side: 190px;
  .r-zoom { column-gap: 34px; }
  .r-name { font-size: calc(68px * var(--l-nm)); font-weight: 800; line-height: 0.88; letter-spacing: -0.03em; overflow-wrap: break-word; }
  .r-role { font-size: 18px; font-weight: 700; color: var(--r-secondary); }
  .r-summary { font-size: 1.1em; padding-block-start: 12px; border-block-start: 6px solid var(--r-secondary); margin-block-start: 8px; }
  .r-heading { font-size: 12.7px; }`,
});
