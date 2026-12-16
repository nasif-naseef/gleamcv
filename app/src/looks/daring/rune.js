import { defineLook } from "../record";

export default defineLook({
  id: "rune",
  name: "Rune",
  tier: "daring",
  fits: ["tech", "creative"],
  summary: "Thick square bullets, square tags and heavy bars, all built from blocks; for game developers.",
  head: "split",
  body: "one",
  section: "bar",
  entry: "indent",
  tags: "tinted",
  bullet: "square",
  pairs: [
    ["Barlow Condensed", "Work Sans"],
    ["Space Grotesk", "Instrument Sans"],
    ["Archivo", "Atkinson Hyperlegible"],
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
  .r-zoom { grid-template-columns: minmax(0, 1fr) auto; }
  .r-name { font-size: calc(50px * var(--l-nm)); font-weight: 800; }
  .r-heading { padding-inline-start: 14px; border-inline-start-width: 12px; font-size: 20px; font-weight: 800; }
  .r-items > article { border-inline-start-width: 6px; border-inline-start-color: var(--l-ink); padding-inline-start: 16px; }
  .r-bullets, .r-achievements { padding-inline-start: 24px; }
  .r-bullets li::before, .r-achievements li::before { margin-inline-start: -24px; margin-block-start: 0.4em; inline-size: 9px; block-size: 9px; }
  .r-skill { border-radius: 0; }`,
});
