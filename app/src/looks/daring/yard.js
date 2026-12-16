import { defineLook } from "../record";

export default defineLook({
  id: "yard",
  name: "Yard",
  tier: "daring",
  fits: ["creative", "next-job"],
  summary: "A strict column grid: a row of ticks under the name and every section kept to the same few columns.",
  head: "plain",
  body: "rail",
  section: "caps",
  entry: "stack",
  tags: "list",
  bullet: "dash",
  pairs: [
    ["Archivo", "Work Sans"],
    ["Mona Sans", "Source Serif 4"],
    ["Libre Franklin", "Instrument Sans"],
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
  --l-rail: 132px;
  --l-railgap: 0px;
  .r-name { font-size: calc(54px * var(--l-nm)); font-weight: 300; letter-spacing: -0.04em; line-height: 1; }
  .r-role { font-size: 17px; font-weight: 600; color: var(--r-secondary); }
  .r-body::before { content: ""; display: block; block-size: 9px; margin-block-end: 12px; border-inline-end: 1px solid var(--l-ink); background: repeating-linear-gradient(to right, var(--l-ink) 0 1px, transparent 1px calc(100% / 12)); }
  .r-heading { font-size: 12.7px; color: var(--l-ink); }
  .r-section > .r-content { padding-inline-start: 26px; border-inline-start: 1px solid var(--l-ink); }
  .r-section { padding-block-end: 0; }`,
});
