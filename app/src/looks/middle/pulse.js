import { defineLook } from "../record";

export default defineLook({
  id: "pulse",
  name: "Pulse",
  tier: "middle",
  fits: ["long-career","tech"],
  summary: "Two hairlines frame the name, with small capital headings and a dated column down the left.",
  head: "rules",
  body: "one",
  section: "caps",
  entry: "dates-start",
  tags: "dots",
  bullet: "dash",
  pairs: [
    ["Libre Franklin", "IBM Plex Serif"],
    ["Work Sans", "Work Sans"],
    ["Newsreader", "Atkinson Hyperlegible"],
  ],
  colours: [
    ["#831826", "#a84348"],
    ["#0050a2", "#2569b8"],
    ["#365b1e", "#53783e"],
    ["#9e2d52", "#b94d6c"],
    ["#7e4b00", "#a16e2b"],
    ["#662162", "#894684"],
  ],
  size: 13.7,
  css: `--l-pad: 60px;
  --l-gut: 118px;
  .r-heading { font-size: 13px; letter-spacing: 0.06em; }`,
});
