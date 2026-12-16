import { defineLook } from "../record";

export default defineLook({
  id: "loop",
  name: "Loop",
  tier: "middle",
  fits: ["next-job","creative"],
  summary: "A plain head, then work on the left and a side column on the right with a hairline between them.",
  head: "plain",
  body: "split",
  section: "rule-above",
  entry: "indent",
  tags: "list",
  bullet: "dash",
  pairs: [
    ["Instrument Sans", "Instrument Sans"],
    ["Fraunces", "Work Sans"],
    ["Archivo", "Atkinson Hyperlegible"],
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
  css: `--l-pad: 56px;`,
});
