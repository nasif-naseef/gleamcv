import { defineLook } from "../record";

export default defineLook({
  id: "tower",
  name: "Tower",
  tier: "daring",
  fits: ["creative", "tech"],
  summary: "The name stacked large in the same left column the section names use, so the page has one strong edge.",
  head: "name-rail",
  body: "rail",
  section: "big",
  entry: "date-under",
  tags: "columns",
  bullet: "chevron",
  pairs: [
    ["Barlow Condensed", "Archivo"],
    ["Mona Sans", "Instrument Sans"],
    ["Space Grotesk", "Work Sans"],
  ],
  colours: [
    ["#161616", "#e0451f"],
    ["#0f2a3d", "#0d77b5"],
    ["#2b1636", "#a6309b"],
    ["#14301f", "#1d8348"],
    ["#33210a", "#c26a00"],
    ["#1a1d3a", "#4a54d6"],
  ],
  size: 13.5,
  css: `--l-size: 13.5px;
  --l-sec: 15px;
  --l-ent: 9px;
  --l-hd: 6px;
  line-height: 1.4;
  --l-pad: 56px;
  --l-rail: 210px;
  --l-railgap: 30px;
  .r-zoom { column-gap: 30px; }
  .r-name { font-size: calc(58px * var(--l-nm)); font-weight: 800; line-height: 0.92; letter-spacing: -0.02em; overflow-wrap: break-word; }
  .r-role { font-size: 15px; font-weight: 600; color: var(--r-secondary); }
  .r-summary { font-size: 1.2em; line-height: 1.4; padding-block-start: 10px; border-block-start: 6px solid var(--r-secondary); margin-block-start: 0; }
  .r-heading { font-size: 22px; letter-spacing: -0.02em; line-height: 1.08; }
  .r-section { padding-block-start: 14px; border-block-start: 2px solid var(--l-ink); }`,
});
