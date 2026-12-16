import { defineLook } from "../record";

export default defineLook({
  id: "notch",
  name: "Notch",
  tier: "middle",
  fits: ["next-job","tech"],
  summary: "Name and role share one line; the work sits beside a tinted column of skills and education.",
  head: "lead-line",
  body: "tint",
  section: "rule-under",
  entry: "stack",
  tags: "ruled",
  bullet: "chevron",
  pairs: [
    ["Space Grotesk", "Space Grotesk"],
    ["IBM Plex Sans", "IBM Plex Sans"],
    ["Mona Sans", "Instrument Sans"],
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
