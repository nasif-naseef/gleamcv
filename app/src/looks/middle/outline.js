import { defineLook } from "../record";

export default defineLook({
  id: "outline",
  name: "Outline",
  tier: "middle",
  fits: ["next-job","tech"],
  summary: "A short bar under the name, boxed headings, and a side column on the right for lists.",
  head: "underbar",
  body: "side-end",
  section: "box",
  entry: "stack",
  tags: "run",
  bullet: "chevron",
  pairs: [
    ["IBM Plex Sans", "IBM Plex Sans"],
    ["Space Grotesk", "Instrument Sans"],
    ["Archivo", "Work Sans"],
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
  css: `--l-side: 232px; --l-pad: 50px; --l-sec: 25px; --l-ent: 14px; line-height: 1.36;
  .r-name { font-size: calc(62px * var(--l-nm)); font-weight: 800; letter-spacing: -0.04em; }
  .r-main { font-size: 1.2em; line-height: 1.46; }`,
});
