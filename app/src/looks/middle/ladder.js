import { defineLook } from "../record";

export default defineLook({
  id: "ladder",
  name: "Ladder",
  tier: "middle",
  fits: ["next-job","tech"],
  summary: "A short bar under a big name, large headings and a thin line down each job.",
  head: "underbar",
  body: "one",
  section: "big",
  entry: "indent",
  tags: "columns",
  bullet: "chevron",
  pairs: [
    ["Space Grotesk", "IBM Plex Sans"],
    ["Archivo", "Archivo"],
    ["Mona Sans", "Mona Sans"],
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
  spacing: "compact",
  css: `--l-pad: 60px;`,
});
