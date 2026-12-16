import { defineLook } from "../record";

export default defineLook({
  id: "nook",
  name: "Nook",
  tier: "middle",
  fits: ["next-job","care"],
  summary: "The name sits at the left and the contacts at the right, with a narrow side column of skills before the work.",
  head: "split",
  body: "side-start",
  section: "run-in",
  entry: "date-under",
  tags: "run",
  bullet: "dot",
  pairs: [
    ["Literata", "Atkinson Hyperlegible"],
    ["Libre Franklin", "Libre Franklin"],
    ["Fraunces", "Work Sans"],
  ],
  colours: [
    ["#662162", "#894684"],
    ["#343843", "#595d69"],
    ["#393f9d", "#535eb9"],
    ["#334a62", "#546b84"],
    ["#005d8b", "#04729e"],
    ["#005136", "#297257"],
  ],
  size: 13.7,
  css: `.resume--look[data-look="nook"] .r-zoom { grid-template-columns: minmax(0, 1fr) minmax(0, 0.5fr); column-gap: 32px; }
  --l-pad: 56px;`,
});
