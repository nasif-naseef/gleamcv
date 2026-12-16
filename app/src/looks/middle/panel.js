import { defineLook } from "../record";

export default defineLook({
  id: "panel",
  name: "Panel",
  tier: "middle",
  fits: ["next-job","formal"],
  summary: "A name over a short bar, centred headings between lines, and each job's title and dates in a narrow column.",
  head: "underbar",
  body: "one",
  section: "lined",
  entry: "narrow-left",
  tags: "run",
  bullet: "chevron",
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
  spacing: "compact",
  css: `--l-pad: 58px;
  --l-sec: 20px;
  --l-ent: 10px;
  .r-heading { font-size: 17px; }`,
});
