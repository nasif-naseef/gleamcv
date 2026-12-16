import { defineLook } from "../record";

export default defineLook({
  id: "gable",
  name: "Gable",
  tier: "safe",
  fits: ["first-job","next-job","creative"],
  summary: "A compact head over a rail of section names, with a plain stack of entries.",
  head: "compact",
  body: "rail",
  section: "plain",
  entry: "stack",
  tags: "run",
  bullet: "dot",
  pairs: [
    ["Instrument Serif","Atkinson Hyperlegible"],
    ["Work Sans","IBM Plex Serif"],
    ["Literata","Instrument Sans"],
  ],
  colours: [
    ["#393f9d","#535eb9"],
    ["#1d4e2b","#3c6a46"],
    ["#982f49","#b04b60"],
    ["#2c2e33","#53555b"],
    ["#934319","#aa5c37"],
    ["#00437f","#2766a1"],
  ],
  size: 13.8,
  css: `--l-pad: 58px;
  --l-rail: 140px;
  .r-heading { font-size: 14.5px; }`,
});
