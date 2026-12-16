import { defineLook } from "../record";

export default defineLook({
  id: "pillar",
  name: "Pillar",
  tier: "middle",
  fits: ["next-job","creative"],
  summary: "Each job gets a narrow column for its title and dates, with the story beside it.",
  head: "plain",
  body: "one",
  section: "rule-above",
  entry: "narrow-left",
  tags: "columns",
  bullet: "dash",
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
  spacing: "compact",
  css: `--l-pad: 50px;
  line-height: 1.33;
  --l-sec: 13px;
  --l-ent: 8px;
  `,
});
