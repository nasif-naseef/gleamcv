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
  size: 13.5,
  css: `--l-ent: 6px; --l-sec: 9px; --l-bul: 2px; line-height: 1.38; --l-size: 13.5px;
  --l-hd: 6px;
  --l-pad: 58px;
  --l-note: 0.28fr;
  .r-name { font-size: calc(30px * var(--l-nm)); font-weight: 700; }
  .r-heading { font-size: 26px; font-weight: 300; letter-spacing: -0.04em; margin-block-end: 6px; color: var(--r-primary); }
  .r-section { padding-block-start: 10px; border-block-start: 4px solid var(--r-primary); }
  .r-item-title { font-size: 1.04em; }`,
});
