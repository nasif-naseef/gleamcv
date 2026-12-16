import { defineLook } from "../record";

export default defineLook({
  id: "nook",
  name: "Nook",
  tier: "middle",
  fits: ["next-job","care"],
  summary: "A plain name, a narrow side column of skills first, and headings that run into a line of text.",
  head: "plain",
  body: "side-start",
  section: "run-in",
  entry: "date-under",
  tags: "run",
  bullet: "dot",
  pairs: [
    ["Literata", "Atkinson Hyperlegible"],
    ["Libre Franklin", "Libre Franklin"],
    ["Fraunces", "Work Sans"],
  ],
  colours: [
    ["#662162", "#894684"],
    ["#343843", "#595d69"],
    ["#393f9d", "#535eb9"],
    ["#334a62", "#546b84"],
    ["#005d8b", "#04729e"],
    ["#005136", "#297257"],
  ],
  size: 13.7,
  css: `--l-pad: 56px;`,
});
