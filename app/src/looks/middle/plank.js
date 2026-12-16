import { defineLook } from "../record";

export default defineLook({
  id: "plank",
  name: "Plank",
  tier: "middle",
  fits: ["first-job","next-job"],
  summary: "A colour band across the top, big headings in a left rail, and the work to their right.",
  head: "band",
  body: "rail",
  section: "big",
  entry: "stack",
  tags: "run",
  bullet: "square",
  pairs: [
    ["Space Grotesk", "Space Grotesk"],
    ["Newsreader", "Instrument Sans"],
    ["Libre Franklin", "Atkinson Hyperlegible"],
  ],
  colours: [
    ["#393f9d", "#535eb9"],
    ["#334a62", "#546b84"],
    ["#005d8b", "#04729e"],
    ["#005136", "#297257"],
    ["#005366", "#127285"],
    ["#784e00", "#9b7233"],
  ],
  size: 13.7,
  css: `--l-pad: 56px;
  --l-rail: 170px;
  .r-heading { font-size: 18px; }`,
});
