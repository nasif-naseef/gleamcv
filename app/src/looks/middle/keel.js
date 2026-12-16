import { defineLook } from "../record";

export default defineLook({
  id: "keel",
  name: "Keel",
  tier: "middle",
  fits: ["care","next-job","formal"],
  summary: "A tall bar beside the name, and a narrow column at the side for skills and education.",
  head: "bar",
  body: "side-end",
  section: "rule-under",
  entry: "stack",
  tags: "list",
  bullet: "chevron",
  pairs: [
    ["IBM Plex Sans", "IBM Plex Sans"],
    ["Literata", "Literata"],
    ["Libre Franklin", "Atkinson Hyperlegible"],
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
  css: `--l-pad: 56px;`,
});
