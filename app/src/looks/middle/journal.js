import { defineLook } from "../record";

export default defineLook({
  id: "journal",
  name: "Journal",
  tier: "middle",
  fits: ["creative","academic"],
  summary: "Name and role on one line, headings that run out to the page edge, dates under each title.",
  head: "lead-line",
  body: "one",
  section: "run-in",
  entry: "date-under",
  tags: "dots",
  bullet: "dash",
  pairs: [
    ["Newsreader", "Newsreader"],
    ["Fraunces", "Source Serif 4"],
    ["EB Garamond", "Libre Franklin"],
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
  css: `--l-pad: 68px;
  .r-heading { font-size: 18px; font-style: italic; }`,
});
