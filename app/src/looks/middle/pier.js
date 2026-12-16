import { defineLook } from "../record";

export default defineLook({
  id: "pier",
  name: "Pier",
  tier: "middle",
  fits: ["first-job","care"],
  summary: "Two hairlines frame the name, a narrow side column comes first, and every job is ruled off.",
  head: "rules",
  body: "side-start",
  section: "run-in",
  entry: "rule",
  tags: "run",
  bullet: "dot",
  pairs: [
    ["EB Garamond", "Source Serif 4"],
    ["Work Sans", "Instrument Sans"],
    ["Literata", "Archivo"],
  ],
  colours: [
    ["#9e2d52", "#b94d6c"],
    ["#7e4b00", "#a16e2b"],
    ["#662162", "#894684"],
    ["#343843", "#595d69"],
    ["#393f9d", "#535eb9"],
    ["#334a62", "#546b84"],
  ],
  size: 13.7,
  css: `--l-pad: 58px;`,
});
