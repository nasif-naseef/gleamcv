import { defineLook } from "../record";

export default defineLook({
  id: "mosaic",
  name: "Mosaic",
  tier: "middle",
  fits: ["creative","first-job"],
  summary: "Name and role share a line, with a narrow side column of skills before the work.",
  head: "lead-line",
  body: "side-start",
  section: "bar",
  entry: "stack",
  tags: "run",
  bullet: "diamond",
  pairs: [
    ["Instrument Sans", "Instrument Sans"],
    ["Fraunces", "Work Sans"],
    ["Mona Sans", "Atkinson Hyperlegible"],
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
  css: `--l-pad: 56px;`,
});
