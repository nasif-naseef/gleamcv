import { defineLook } from "../record";

export default defineLook({
  id: "meadow",
  name: "Meadow",
  tier: "middle",
  fits: ["care","formal"],
  summary: "A centred head and soft lined headings, with a quiet side column for short lists.",
  head: "centred",
  body: "side-end",
  section: "lined",
  entry: "date-under",
  tags: "list",
  bullet: "dot",
  pairs: [
    ["Literata", "Literata"],
    ["Source Serif 4", "Atkinson Hyperlegible"],
    ["Fraunces", "Libre Franklin"],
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
  css: `--l-pad: 58px;`,
});
