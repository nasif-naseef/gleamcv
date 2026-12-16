import { defineLook } from "../record";

export default defineLook({
  id: "fennel",
  name: "Fennel",
  tier: "safe",
  fits: ["tech","next-job","creative"],
  summary: "The head lines up with the text column, and a quiet side column holds skills and education.",
  head: "aligned",
  body: "side-end",
  section: "plain",
  entry: "stack",
  tags: "run",
  bullet: "dot",
  pairs: [
    ["Instrument Sans","Instrument Sans"],
    ["Fraunces","Source Serif 4"],
    ["Space Grotesk","Literata"],
  ],
  colours: [
    ["#1d4e2b","#3c6a46"],
    ["#393f9d","#535eb9"],
    ["#934319","#aa5c37"],
    ["#444e5e","#5f6a7a"],
    ["#7f1e30","#9d404c"],
    ["#00437f","#2766a1"],
  ],
  size: 13.8,
  css: `--l-pad: 56px;
  --l-side: 178px;
  .r-name { font-size: calc(38px * var(--l-nm)); }
  .r-heading { font-size: 14.5px; }`,
});
