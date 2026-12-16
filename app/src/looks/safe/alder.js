import { defineLook } from "../record";

export default defineLook({
  id: "alder",
  name: "Alder",
  tier: "safe",
  fits: ["next-job","long-career","formal"],
  summary: "Dates in a coloured column at the left, with hairlines between the sections.",
  head: "plain",
  body: "one",
  section: "rule-above",
  entry: "dates-start",
  tags: "run",
  bullet: "dash",
  pairs: [
    ["Source Serif 4","IBM Plex Sans"],
    ["Literata","Work Sans"],
    ["Newsreader","Instrument Sans"],
  ],
  colours: [
    ["#005d8b","#04729e"],
    ["#08633d","#307954"],
    ["#934319","#aa5c37"],
    ["#982f49","#b04b60"],
    ["#444e5e","#5f6a7a"],
    ["#6a3975","#83548e"],
  ],
  size: 13.8,
  css: `--l-pad: 62px;
  .r-name { font-weight: 500; letter-spacing: -0.02em; }
  .r-heading { font-size: 14.5px; }
  .r-dates { font-size: 0.92em; }`,
});
