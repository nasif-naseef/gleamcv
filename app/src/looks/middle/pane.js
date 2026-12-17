import { defineLook } from "../record";

export default defineLook({
  id: "pane",
  name: "Pane",
  tier: "middle",
  fits: ["next-job","creative"],
  summary: "Name at the left and contacts at the right, then solid heading tabs and dates under each job title.",
  head: "split",
  body: "one",
  section: "tab",
  entry: "date-under",
  tags: "dots",
  bullet: "dot",
  pairs: [
    ["Archivo", "Archivo"],
    ["Source Serif 4", "Instrument Sans"],
    ["Newsreader", "Work Sans"],
  ],
  colours: [
    ["#005d8b", "#04729e"],
    ["#005136", "#297257"],
    ["#005366", "#127285"],
    ["#784e00", "#9b7233"],
    ["#973023", "#b24e40"],
    ["#15632f", "#3c7f4d"],
  ],
  size: 13.7,
  spacing: "compact",
  css: `.r-zoom { grid-template-columns: minmax(0, 1fr) fit-content(46%); column-gap: 32px; }
  .r-contacts { overflow-wrap: normal; white-space: nowrap; }
  --l-pad: 58px;`,
});
