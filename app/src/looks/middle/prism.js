import { defineLook } from "../record";

export default defineLook({
  id: "prism",
  name: "Prism",
  tier: "middle",
  fits: ["tech","creative"],
  summary: "A solid name bar, headings that run into a line of text, and a route of dated jobs.",
  head: "bar",
  body: "one",
  section: "run-in",
  entry: "route",
  tags: "columns",
  bullet: "diamond",
  pairs: [
    ["Instrument Sans", "Instrument Sans"],
    ["Archivo", "Literata"],
    ["Source Serif 4", "Libre Franklin"],
  ],
  colours: [
    ["#365b1e", "#53783e"],
    ["#9e2d52", "#b94d6c"],
    ["#7e4b00", "#a16e2b"],
    ["#662162", "#894684"],
    ["#343843", "#595d69"],
    ["#393f9d", "#535eb9"],
  ],
  size: 13.7,
  css: `--l-pad: 56px;`,
});
