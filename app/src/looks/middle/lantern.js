import { defineLook } from "../record";

export default defineLook({
  id: "lantern",
  name: "Lantern",
  tier: "middle",
  fits: ["care","creative"],
  summary: "A round portrait beside the name, solid tabs for headings and a side column for the short lists.",
  head: "photo-start",
  body: "side-end",
  section: "tab",
  entry: "stack",
  tags: "outline",
  bullet: "dot",
  pairs: [
    ["Work Sans", "Work Sans"],
    ["Fraunces", "Atkinson Hyperlegible"],
    ["Mona Sans", "Source Serif 4"],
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
  css: `--l-ent: 20px; --l-sec: 30px; --l-side: 232px; --l-pad: 56px;
  .r-main { font-size: 1.22em; line-height: 1.46; }`,
});
