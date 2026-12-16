import { defineLook } from "../record";

export default defineLook({
  id: "scale",
  name: "Scale",
  tier: "daring",
  fits: ["creative", "next-job"],
  summary: "Section titles set very large and light, everything else small and exact; a clear sense of scale.",
  head: "plain",
  body: "one",
  section: "plain",
  entry: "narrow-left",
  tags: "run",
  bullet: "dash",
  pairs: [
    ["Fraunces", "Instrument Sans"],
    ["Newsreader", "Work Sans"],
    ["Instrument Serif", "Libre Franklin"],
  ],
  colours: [
    ["#1a1a22", "#b3342c"],
    ["#112a45", "#2565b5"],
    ["#2b1a33", "#9b3a9e"],
    ["#132a1e", "#25784a"],
    ["#30220f", "#a8650c"],
    ["#1f1f38", "#594dc0"],
  ],
  size: 13.7,
  css: `--l-pad: 58px;
  --l-note: 0.28fr;
  .r-name { font-size: calc(36px * var(--l-nm)); font-weight: 600; }
  .r-heading { font-size: 40px; font-weight: 400; letter-spacing: -0.03em; line-height: 1; margin-block-end: 14px; color: var(--r-primary); }
  .r-section { padding-block-start: 12px; border-block-start: 1px solid var(--r-secondary); }
  .r-item-title { font-size: 1.04em; }`,
});
