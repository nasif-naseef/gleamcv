import { defineLook } from "../record";

export default defineLook({
  id: "pebble",
  name: "Pebble",
  tier: "middle",
  fits: ["creative","first-job"],
  summary: "A round portrait and name on top, then two columns split by a hairline, with soft lined headings.",
  head: "photo-start",
  body: "split",
  section: "lined",
  entry: "rule",
  tags: "run",
  bullet: "dot",
  pairs: [
    ["Fraunces", "Instrument Sans"],
    ["Libre Franklin", "Source Serif 4"],
    ["Mona Sans", "Atkinson Hyperlegible"],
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
