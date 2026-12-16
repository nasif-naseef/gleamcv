import { defineLook } from "../record";

export default defineLook({
  id: "ink",
  name: "Ink",
  tier: "middle",
  fits: ["tech","next-job"],
  summary: "Name and contacts in a narrow column, a large summary beside them, then the work.",
  head: "name-rail",
  body: "one",
  section: "rule-above",
  entry: "stack",
  tags: "columns",
  bullet: "dot",
  pairs: [
    ["Space Grotesk", "Instrument Sans"],
    ["Mona Sans", "Mona Sans"],
    ["Archivo", "Work Sans"],
  ],
  colours: [
    ["#005136", "#297257"],
    ["#005366", "#127285"],
    ["#784e00", "#9b7233"],
    ["#973023", "#b24e40"],
    ["#15632f", "#3c7f4d"],
    ["#00437f", "#2766a1"],
  ],
  size: 13.7,
  spacing: "compact",
  css: `--l-pad: 48px; --l-ent: 7px; --l-sec: 13px; line-height: 1.4; --l-rail: 210px;
  .r-summary { font-size: 15.5px; }`,
});
