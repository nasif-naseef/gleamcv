import { defineLook } from "../record";

export default defineLook({
  id: "prow",
  name: "Prow",
  tier: "middle",
  fits: ["first-job","tech"],
  summary: "A bar under the name, a narrow side column first, and solid heading tabs over indented jobs.",
  head: "underbar",
  body: "side-start",
  section: "tab",
  entry: "indent",
  tags: "run",
  bullet: "square",
  pairs: [
    ["Work Sans", "Work Sans"],
    ["Space Grotesk", "Literata"],
    ["Archivo", "Instrument Sans"],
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
  css: `--l-pad: 56px;`,
});
