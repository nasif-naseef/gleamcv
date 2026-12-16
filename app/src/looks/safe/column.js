import { defineLook } from "../record";

export default defineLook({
  id: "column",
  name: "Column",
  tier: "safe",
  fits: ["first-job","next-job","creative"],
  summary: "The head is a narrow left column with the summary beside it; dates line up with it.",
  head: "name-rail",
  body: "one",
  section: "rule-above",
  entry: "dates-start",
  tags: "run",
  bullet: "dot",
  pairs: [
    ["Mona Sans","Mona Sans"],
    ["Space Grotesk","IBM Plex Sans"],
    ["Barlow Condensed","Work Sans"],
  ],
  colours: [
    ["#005d8b","#04729e"],
    ["#1d4e2b","#3c6a46"],
    ["#784e00","#9b7233"],
    ["#982f49","#b04b60"],
    ["#2c2e33","#53555b"],
    ["#393f9d","#535eb9"],
  ],
  size: 13.8,
  css: `--l-pad: 58px;
  --l-rail: 172px;
  --l-date: 172px;
  .r-name { font-size: calc(30px * var(--l-nm)); }
  .r-dates { font-weight: 500; color: var(--l-soft); }
  .r-heading { font-size: 14.5px; }`,
});
