import { defineLook } from "../record";

export default defineLook({
  id: "marker",
  name: "Marker",
  tier: "middle",
  fits: ["first-job","creative"],
  summary: "A bar by the name, solid tabs for headings and a ruled line between jobs.",
  head: "bar",
  body: "one",
  section: "tab",
  entry: "rule",
  tags: "tinted",
  bullet: "square",
  pairs: [
    ["Libre Franklin", "Libre Franklin"],
    ["Mona Sans", "IBM Plex Serif"],
    ["Archivo", "Work Sans"],
  ],
  colours: [
    ["#334a62", "#546b84"],
    ["#005d8b", "#04729e"],
    ["#005136", "#297257"],
    ["#005366", "#127285"],
    ["#784e00", "#9b7233"],
    ["#973023", "#b24e40"],
  ],
  size: 13.7,
  spacing: "compact",
  css: `--l-pad: 58px;`,
});
