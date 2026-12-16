import { defineLook } from "../record";

export default defineLook({
  id: "wide",
  name: "Wide",
  tier: "daring",
  fits: ["creative", "academic"],
  summary: "Very wide margins around one narrow column, with the section names set out in the margin; for editors.",
  head: "lead-line",
  body: "rail",
  section: "plain",
  entry: "stack",
  tags: "run",
  bullet: "dash",
  pairs: [
    ["Newsreader", "Instrument Sans"],
    ["Source Serif 4", "Work Sans"],
    ["Literata", "Libre Franklin"],
  ],
  colours: [
    ["#1c1c1c", "#9e2b25"],
    ["#1a2233", "#2b5fa8"],
    ["#2a1d28", "#a03a78"],
    ["#1b2a22", "#2f7d57"],
    ["#2b2418", "#a3701a"],
    ["#222127", "#5b4bb3"],
  ],
  size: 13.7,
  css: `--l-pad: 70px;
  --l-rail: 112px;
  --l-railgap: 26px;
  .r-name { font-size: calc(36px * var(--l-nm)); font-weight: 500; }
  .r-role { font-size: 15px; }
  .r-heading { font-size: 14px; font-weight: 600; color: var(--r-secondary); }
  .r-section { padding-block-start: 14px; border-block-start: 1px solid var(--l-hair); }
  .r-body { margin-block-start: 34px; }`,
});
