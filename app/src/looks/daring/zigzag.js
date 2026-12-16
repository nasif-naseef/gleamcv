import { defineLook } from "../record";

export default defineLook({
  id: "zigzag",
  name: "Zigzag",
  tier: "daring",
  fits: ["creative", "next-job"],
  summary: "Entries alternate between two columns, each a step lower than the last, so the eye zigzags down the page.",
  head: "underbar",
  body: "one",
  section: "plain",
  entry: "date-under",
  tags: "columns",
  bullet: "chevron",
  pairs: [
    ["Mona Sans", "Work Sans"],
    ["Fraunces", "Instrument Sans"],
    ["Space Grotesk", "Source Serif 4"],
  ],
  colours: [
    ["#161616", "#e0451f"],
    ["#0f2a3d", "#0d77b5"],
    ["#2b1636", "#a6309b"],
    ["#14301f", "#1d8348"],
    ["#33210a", "#c26a00"],
    ["#1a1d3a", "#4a54d6"],
  ],
  size: 13.7,
  css: `--l-pad: 54px;
  .r-name { font-size: calc(50px * var(--l-nm)); font-weight: 800; letter-spacing: -0.04em; }
  .r-heading { font-size: 22px; font-weight: 800; color: var(--l-ink); }
  .r-items { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); column-gap: 30px; row-gap: 14px; align-items: start; }
  .r-items > article:nth-child(odd) { padding-inline-end: 12px; border-inline-end: 3px solid var(--r-secondary); }
  .r-items > article:nth-child(even) { margin-block-start: 28px; padding-inline-start: 12px; border-inline-start: 3px solid var(--l-ink); }
  .r-items > .r-earlier { grid-column: 1 / -1; }`,
});
