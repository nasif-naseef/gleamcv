import { defineLook } from "../record";

export default defineLook({
  id: "mast",
  name: "Mast",
  tier: "middle",
  fits: ["next-job","long-career"],
  summary: "A deep band across the top, then a clean ledger of dated work.",
  head: "band",
  body: "one",
  section: "rule-under",
  entry: "dates-start",
  tags: "dots",
  bullet: "dot",
  pairs: [
    ["Libre Franklin", "IBM Plex Serif"],
    ["Archivo", "Archivo"],
    ["Source Serif 4", "Work Sans"],
  ],
  colours: [
    ["#15632f", "#3c7f4d"],
    ["#00437f", "#2766a1"],
    ["#831826", "#a84348"],
    ["#0050a2", "#2569b8"],
    ["#365b1e", "#53783e"],
    ["#9e2d52", "#b94d6c"],
  ],
  size: 13.7,
  css: `--l-pad: 60px;
  --l-gut: 118px;`,
});
