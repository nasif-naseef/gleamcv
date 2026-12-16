import { defineLook } from "../record";

export default defineLook({
  id: "wire",
  name: "Wire",
  tier: "daring",
  fits: ["tech", "next-job"],
  summary: "Every block is drawn in thin lines, like a wiring diagram, for engineers and hardware founders.",
  head: "lead-line",
  body: "split",
  section: "box",
  entry: "rule",
  tags: "ruled",
  bullet: "square",
  pairs: [
    ["Space Grotesk", "Instrument Sans"],
    ["IBM Plex Sans", "Source Serif 4"],
    ["Archivo", "Atkinson Hyperlegible"],
  ],
  colours: [
    ["#0e1b22", "#0e7a6b"],
    ["#1b1d2b", "#5b52d4"],
    ["#241a14", "#c4510c"],
    ["#10241a", "#1a8744"],
    ["#26122b", "#a3279b"],
    ["#1a2230", "#1f6fc9"],
  ],
  size: 13.7,
  css: `--l-pad: 52px;
  --l-side: 182px;
  --l-colgap: 34px;
  header { padding: 16px 20px 16px; border: 1px solid var(--l-ink); }
  .r-name { font-size: calc(38px * var(--l-nm)); font-weight: 600; }
  .r-role { font-family: var(--r-head); font-size: 14.5px; font-weight: 500; color: var(--r-secondary); }
  .r-summary { border-block-start-color: var(--l-hair); }
  .r-contacts { margin-block-start: 0; padding: 9px 20px; border: 1px solid var(--l-ink); border-block-start: 0; gap: 2px 22px; justify-content: flex-start; }
  .r-heading { font-size: 14px; }`,
});
