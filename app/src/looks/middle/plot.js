import { defineLook } from "../record";

export default defineLook({
  id: "plot",
  name: "Plot",
  tier: "middle",
  fits: ["long-career","formal"],
  summary: "The name and contacts line up on a grid, then a dated ledger of work under ruled headings.",
  head: "aligned",
  body: "one",
  section: "rule-above",
  entry: "dates-start",
  tags: "dots",
  bullet: "dash",
  pairs: [
    ["IBM Plex Serif", "IBM Plex Serif"],
    ["Archivo", "Libre Franklin"],
    ["Source Serif 4", "Atkinson Hyperlegible"],
  ],
  colours: [
    ["#973023", "#b24e40"],
    ["#15632f", "#3c7f4d"],
    ["#00437f", "#2766a1"],
    ["#831826", "#a84348"],
    ["#0050a2", "#2569b8"],
    ["#365b1e", "#53783e"],
  ],
  size: 13.7,
  css: `--l-pad: 60px;
  --l-gut: 118px;`,
});
