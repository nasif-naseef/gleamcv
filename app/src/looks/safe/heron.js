import { defineLook } from "../record";

export default defineLook({
  id: "heron",
  name: "Heron",
  tier: "safe",
  fits: ["formal","long-career","tech"],
  summary: "Name at the left and contacts stacked at the right, with a ruled side column.",
  head: "split",
  body: "side-end",
  section: "rule-above",
  entry: "stack",
  tags: "run",
  bullet: "dot",
  pairs: [
    ["IBM Plex Serif","IBM Plex Sans"],
    ["Archivo","Work Sans"],
    ["Libre Franklin","Literata"],
  ],
  colours: [
    ["#444e5e","#5f6a7a"],
    ["#183356","#2e496b"],
    ["#1d4e2b","#3c6a46"],
    ["#784e00","#9b7233"],
    ["#982f49","#b04b60"],
    ["#393f9d","#535eb9"],
  ],
  size: 13.8,
  css: `--l-pad: 56px;
  --l-side: 185px;
  .r-zoom { grid-template-columns: minmax(0, 1fr) 205px; column-gap: 30px; }
  .r-heading { font-size: 14.5px; }`,
});
