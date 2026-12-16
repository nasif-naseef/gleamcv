import { defineLook } from "../record";

export default defineLook({
  id: "oak",
  name: "Oak",
  tier: "middle",
  fits: ["formal","long-career"],
  summary: "A name and role on one line, large serif headings and ruled entries, for a steady, traditional page.",
  head: "lead-line",
  body: "one",
  section: "big",
  entry: "rule",
  tags: "run",
  bullet: "dash",
  pairs: [
    ["Source Serif 4", "Source Serif 4"],
    ["EB Garamond", "Libre Franklin"],
    ["Newsreader", "IBM Plex Sans"],
  ],
  colours: [
    ["#005366", "#127285"],
    ["#784e00", "#9b7233"],
    ["#973023", "#b24e40"],
    ["#15632f", "#3c7f4d"],
    ["#00437f", "#2766a1"],
    ["#831826", "#a84348"],
  ],
  size: 13.7,
  spacing: "compact",
  css: `--l-pad: 60px;`,
});
