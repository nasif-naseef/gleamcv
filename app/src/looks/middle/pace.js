import { defineLook } from "../record";

export default defineLook({
  id: "pace",
  name: "Pace",
  tier: "middle",
  fits: ["tech","long-career"],
  summary: "Name and role share a line, headings carry an accent bar, and each job takes a single line of facts.",
  head: "lead-line",
  body: "one",
  section: "bar",
  entry: "compact-row",
  tags: "ruled",
  bullet: "chevron",
  pairs: [
    ["IBM Plex Sans", "Atkinson Hyperlegible"],
    ["Space Grotesk", "Space Grotesk"],
    ["Libre Franklin", "IBM Plex Serif"],
  ],
  colours: [
    ["#15632f", "#3c7f4d"],
    ["#00437f", "#2766a1"],
    ["#831826", "#a84348"],
    ["#0050a2", "#2569b8"],
    ["#365b1e", "#53783e"],
    ["#9e2d52", "#b94d6c"],
  ],
  size: 13.7,
  css: `--l-pad: 58px;`,
});
