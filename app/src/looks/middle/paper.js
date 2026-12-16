import { defineLook } from "../record";

export default defineLook({
  id: "paper",
  name: "Paper",
  tier: "middle",
  fits: ["formal","care"],
  summary: "A centred name above a tinted column of skills, with large quiet headings over the work.",
  head: "centred",
  body: "tint",
  section: "big",
  entry: "stack",
  tags: "run",
  bullet: "dot",
  pairs: [
    ["Newsreader", "Newsreader"],
    ["Libre Franklin", "Source Serif 4"],
    ["Instrument Serif", "Work Sans"],
  ],
  colours: [
    ["#00437f", "#2766a1"],
    ["#831826", "#a84348"],
    ["#0050a2", "#2569b8"],
    ["#365b1e", "#53783e"],
    ["#9e2d52", "#b94d6c"],
    ["#7e4b00", "#a16e2b"],
  ],
  size: 13.7,
  css: `--l-pad: 56px;`,
});
