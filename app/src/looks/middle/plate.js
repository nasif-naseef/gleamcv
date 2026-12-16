import { defineLook } from "../record";

export default defineLook({
  id: "plate",
  name: "Plate",
  tier: "middle",
  fits: ["next-job","formal"],
  summary: "A small name and role on one line, headings between hairlines, plain jobs with the dates at the end.",
  head: "compact",
  body: "one",
  section: "lined",
  entry: "stack",
  tags: "run",
  bullet: "chevron",
  pairs: [
    ["IBM Plex Serif", "IBM Plex Sans"],
    ["Space Grotesk", "Work Sans"],
    ["Newsreader", "Archivo"],
  ],
  colours: [
    ["#343843", "#595d69"],
    ["#393f9d", "#535eb9"],
    ["#334a62", "#546b84"],
    ["#005d8b", "#04729e"],
    ["#005136", "#297257"],
    ["#005366", "#127285"],
  ],
  size: 13.7,
  css: `--l-pad: 54px;
  --l-sec: 22px;
  --l-ent: 10px;`,
});
