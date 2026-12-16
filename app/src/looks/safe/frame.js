import { defineLook } from "../record";

export default defineLook({
  id: "frame",
  name: "Frame",
  tier: "safe",
  fits: ["next-job","formal","tech"],
  summary: "A bar beside the name, underlined section names and the date under each job title.",
  head: "headline",
  body: "one",
  section: "rule-under",
  entry: "date-under",
  tags: "run",
  bullet: "square",
  pairs: [
    ["IBM Plex Sans","IBM Plex Sans"],
    ["Archivo","Source Serif 4"],
    ["Source Serif 4","Work Sans"],
  ],
  colours: [
    ["#444e5e","#5f6a7a"],
    ["#005459","#1d7074"],
    ["#7f1e30","#9d404c"],
    ["#08633d","#307954"],
    ["#6a3975","#83548e"],
    ["#005d8b","#04729e"],
  ],
  size: 13.8,
  css: `--l-sec: 17px; --l-ent: 10px; --l-hd: 7px; --l-bul: 2px; line-height: 1.38;
  --l-pad: 58px;
  .r-name { font-size: calc(36px * var(--l-nm)); }
  .r-heading { font-size: 14.5px; }`,
});
