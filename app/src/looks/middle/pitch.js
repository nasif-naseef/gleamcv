import { defineLook } from "../record";

export default defineLook({
  id: "pitch",
  name: "Pitch",
  tier: "middle",
  fits: ["creative","first-job"],
  summary: "A round portrait and name over a rail of section names, with ruled headings and dates under each job.",
  head: "photo-start",
  body: "rail",
  section: "rule-above",
  entry: "date-under",
  tags: "run",
  bullet: "plain",
  pairs: [
    ["Fraunces", "Instrument Sans"],
    ["Mona Sans", "Atkinson Hyperlegible"],
    ["Literata", "Libre Franklin"],
  ],
  colours: [
    ["#7e4b00", "#a16e2b"],
    ["#662162", "#894684"],
    ["#343843", "#595d69"],
    ["#393f9d", "#535eb9"],
    ["#334a62", "#546b84"],
    ["#005d8b", "#04729e"],
  ],
  size: 13.7,
  css: `--l-pad: 56px;`,
});
