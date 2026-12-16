import { defineLook } from "../record";

export default defineLook({
  id: "needle",
  name: "Needle",
  tier: "middle",
  fits: ["first-job","next-job"],
  summary: "Section names in a narrow left rail, each marked with a thick accent bar.",
  head: "plain",
  body: "rail",
  section: "bar",
  entry: "stack",
  tags: "run",
  bullet: "square",
  pairs: [
    ["Work Sans", "Work Sans"],
    ["Archivo", "Instrument Sans"],
    ["Libre Franklin", "Libre Franklin"],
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
  css: `--l-pad: 60px;`,
});
