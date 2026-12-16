import { defineLook } from "../record";

export default defineLook({
  id: "pivot",
  name: "Pivot",
  tier: "middle",
  fits: ["tech","next-job"],
  summary: "A small name on top, then two columns split by a hairline, with accent bars on the headings.",
  head: "compact",
  body: "split",
  section: "bar",
  entry: "stack",
  tags: "run",
  bullet: "chevron",
  pairs: [
    ["Instrument Sans", "Instrument Sans"],
    ["Literata", "Work Sans"],
    ["Mona Sans", "Source Serif 4"],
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
