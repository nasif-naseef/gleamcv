import { defineLook } from "../record";

export default defineLook({
  id: "quarter",
  name: "Quarter",
  tier: "daring",
  fits: ["tech", "next-job"],
  summary: "A tinted column down a quarter of every page holds the facts; the work sits in boxes beside it.",
  head: "plain",
  body: "tint",
  section: "box",
  entry: "indent",
  tags: "list",
  bullet: "dash",
  pairs: [
    ["Mona Sans", "Instrument Sans"],
    ["Archivo", "Work Sans"],
    ["Space Grotesk", "Libre Franklin"],
  ],
  colours: [
    ["#13233a", "#1f63c9"],
    ["#1d2b24", "#16794b"],
    ["#2b1b33", "#9a3aa8"],
    ["#33201a", "#c2410c"],
    ["#241f3d", "#5b4bd0"],
    ["#1f2328", "#0e7490"],
  ],
  size: 13.7,
  css: `--l-pad: 52px;
  --l-side: 188px;
  .r-name { font-size: calc(54px * var(--l-nm)); font-weight: 800; line-height: 0.96; letter-spacing: -0.035em; }
  .r-role { font-size: 18px; font-weight: 600; }
  .r-heading { font-size: 14.5px; }
  .r-side .r-heading { font-size: 17px; font-weight: 800; color: var(--l-ink); }
  .r-items > article { border-inline-start-width: 4px; border-inline-start-color: var(--r-secondary); }
  .r-side .r-items > article { border: 0; }`,
});
