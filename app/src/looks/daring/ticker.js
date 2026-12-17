import { defineLook } from "../record";

export default defineLook({
  id: "ticker",
  name: "Ticker",
  tier: "daring",
  fits: ["tech", "first-job"],
  summary: "Monospaced headings and one tight line per job, like a feed of events; for people who build things.",
  head: "compact",
  body: "one",
  section: "caps",
  entry: "compact-row",
  tags: "mono",
  bullet: "square",
  pairs: [
    ["IBM Plex Mono", "IBM Plex Sans"],
    ["Space Grotesk", "Instrument Sans"],
    ["IBM Plex Mono", "Atkinson Hyperlegible"],
  ],
  colours: [
    ["#0e1b22", "#0e7a6b"],
    ["#1b1d2b", "#5b52d4"],
    ["#241a14", "#c4510c"],
    ["#10241a", "#1a8744"],
    ["#26122b", "#a3279b"],
    ["#1a2230", "#1f6fc9"],
  ],
  size: 13.7,
  css: `--l-pad: 52px;
  --l-date: 150px;
  .r-name { font-size: calc(34px * var(--l-nm)); font-weight: 600; letter-spacing: -0.02em; }
  .r-heading { font-size: 12.7px; font-weight: 600; letter-spacing: 0; color: var(--r-secondary); padding-block-end: 4px; border-block-end: 1px dashed var(--l-rule); }
  .r-dates { font-family: var(--r-head); font-size: 0.86em; color: var(--r-primary); }
  .r-contacts { font-family: var(--r-head); font-size: 0.86em; }
  .r-skill { font-size: 0.96em; }
  &[dir="rtl"] :is(.r-dates, .r-contacts, .r-skill) { font-family: inherit; }`,
});
