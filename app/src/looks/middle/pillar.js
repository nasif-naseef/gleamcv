import { defineLook } from "../record";

export default defineLook({
  id: "pillar",
  name: "Pillar",
  tier: "middle",
  fits: ["next-job","creative"],
  summary: "Name and contacts stand in a column at the left, and headings are solid tabs over a route of jobs.",
  head: "name-rail",
  body: "one",
  section: "tab",
  entry: "route",
  tags: "columns",
  bullet: "diamond",
  pairs: [
    ["Archivo", "IBM Plex Serif"],
    ["Work Sans", "Work Sans"],
    ["Fraunces", "Libre Franklin"],
  ],
  colours: [
    ["#784e00", "#9b7233"],
    ["#973023", "#b24e40"],
    ["#15632f", "#3c7f4d"],
    ["#00437f", "#2766a1"],
    ["#831826", "#a84348"],
    ["#0050a2", "#2569b8"],
  ],
  size: 13.7,
  css: `--l-pad: 56px;
  --l-rail: 210px;`,
});
