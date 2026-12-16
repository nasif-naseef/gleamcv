import { defineLook } from "../record";

export default defineLook({
  id: "orbit",
  name: "Orbit",
  tier: "middle",
  fits: ["creative","first-job"],
  summary: "A round portrait beside the name, headings that run into a line, and the date on the same line as each job.",
  head: "photo-start",
  body: "one",
  section: "run-in",
  entry: "inline",
  tags: "dots",
  bullet: "dot",
  pairs: [
    ["Instrument Serif", "Instrument Sans"],
    ["Mona Sans", "Source Serif 4"],
    ["Newsreader", "Archivo"],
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
  css: `--l-pad: 58px;
  .r-heading { font-size: 17px; font-weight: 700; }`,
});
