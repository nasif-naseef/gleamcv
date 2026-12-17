import { defineLook } from "../record";

export default defineLook({
  id: "inset",
  name: "Inset",
  tier: "middle",
  fits: ["next-job","formal"],
  summary: "The head on a pale card, dates in a column of their own beside each job.",
  head: "tint",
  body: "one",
  section: "rule-under",
  entry: "dates-start",
  tags: "run",
  bullet: "dash",
  pairs: [
    ["Libre Franklin", "Libre Franklin"],
    ["Source Serif 4", "IBM Plex Sans"],
    ["Mona Sans", "Mona Sans"],
  ],
  colours: [
    ["#00437f", "#2766a1"],
    ["#831826", "#a84348"],
    ["#0050a2", "#2569b8"],
    ["#365b1e", "#53783e"],
    ["#9e2d52", "#b94d6c"],
    ["#7e4b00", "#a16e2b"],
  ],
  size: 13.7,
  spacing: "compact",
  css: `--l-pad: 50px;
  line-height: 1.3;
  --l-sec: 15px;
  --l-ent: 8px;
  --l-gut: 120px;`,
});
