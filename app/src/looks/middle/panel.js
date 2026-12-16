import { defineLook } from "../record";

export default defineLook({
  id: "panel",
  name: "Panel",
  tier: "middle",
  fits: ["next-job","formal"],
  summary: "The head sits on a pale panel, with small capital headings and each job in its own outlined box.",
  head: "tint",
  body: "one",
  section: "caps",
  entry: "outlined",
  tags: "outline",
  bullet: "square",
  pairs: [
    ["Libre Franklin", "Libre Franklin"],
    ["Source Serif 4", "Atkinson Hyperlegible"],
    ["Mona Sans", "Instrument Sans"],
  ],
  colours: [
    ["#0050a2", "#2569b8"],
    ["#365b1e", "#53783e"],
    ["#9e2d52", "#b94d6c"],
    ["#7e4b00", "#a16e2b"],
    ["#662162", "#894684"],
    ["#343843", "#595d69"],
  ],
  size: 13.7,
  css: `--l-pad: 58px;
  --l-sec: 20px;
  --l-ent: 10px;
  .r-heading { font-size: 13px; letter-spacing: 0.06em; }`,
});
