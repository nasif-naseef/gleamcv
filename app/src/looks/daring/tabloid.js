import { defineLook } from "../record";

export default defineLook({
  id: "tabloid",
  name: "Tabloid",
  tier: "daring",
  fits: ["creative", "long-career"],
  summary: "A bold black nameplate, thick rules and a side column; made for people who write for a living.",
  head: "lead-line",
  body: "side-end",
  section: "rule-under",
  entry: "date-under",
  tags: "dots",
  bullet: "square",
  pairs: [
    ["Fraunces", "Instrument Sans"],
    ["Archivo", "Source Serif 4"],
    ["Newsreader", "Work Sans"],
  ],
  colours: [
    ["#111111", "#d12b1f"],
    ["#0c2340", "#1d62c0"],
    ["#2a1230", "#a8309a"],
    ["#10281c", "#157a46"],
    ["#33200a", "#bd6409"],
    ["#1e1c3a", "#5448cf"],
  ],
  size: 13.7,
  css: `--l-pad: 56px;
  --l-side: 196px;
  --l-sec: 22px;
  header { padding-block-end: 14px; border-block-end: 6px solid var(--l-ink); }
  .r-name { font-size: calc(46px * var(--l-nm)); font-weight: 800; letter-spacing: -0.035em; }
  .r-role { font-size: 17px; font-weight: 700; }
  .r-summary { font-size: 1.1em; font-weight: 500; border-block-start-color: var(--l-ink); }
  .r-heading { border-block-end-width: 4px; font-size: 17px; }
  .r-item-title { font-size: 1.07em; }`,
});
