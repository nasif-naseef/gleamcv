import { defineLook } from "../record";

export default defineLook({
  id: "joint",
  name: "Joint",
  tier: "middle",
  fits: ["creative","next-job"],
  summary: "Contacts stacked at the right of the name, headings marked with a short bar, skills in plain columns.",
  head: "split",
  body: "one",
  section: "bar",
  entry: "dates-start",
  tags: "columns",
  bullet: "square",
  pairs: [
    ["Archivo", "Archivo"],
    ["Fraunces", "Work Sans"],
    ["Space Grotesk", "IBM Plex Sans"],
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
  spacing: "compact",
  css: `--l-pad: 50px;
  .r-zoom { grid-template-columns: minmax(0, 1fr) fit-content(46%); column-gap: 32px; }
  .r-contacts { overflow-wrap: normal; white-space: nowrap; }`,
});
