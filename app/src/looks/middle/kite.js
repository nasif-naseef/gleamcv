import { defineLook } from "../record";

export default defineLook({
  id: "kite",
  name: "Kite",
  tier: "middle",
  fits: ["first-job","creative"],
  summary: "A coloured band on top and a narrow side column first, so skills come before the work.",
  head: "band",
  body: "side-start",
  section: "plain",
  entry: "stack",
  tags: "run",
  bullet: "square",
  pairs: [
    ["Work Sans", "Work Sans"],
    ["Mona Sans", "Source Serif 4"],
    ["Libre Franklin", "Libre Franklin"],
  ],
  colours: [
    ["#343843", "#595d69"],
    ["#393f9d", "#535eb9"],
    ["#334a62", "#546b84"],
    ["#005d8b", "#04729e"],
    ["#005136", "#297257"],
    ["#005366", "#127285"],
  ],
  size: 13.7,
  css: `--l-pad: 60px;
  --l-sec: 20px;
  .r-heading { font-size: 16px; }`,
});
