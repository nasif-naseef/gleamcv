import { defineLook } from "../record";

export default defineLook({
  id: "tape",
  name: "Tape",
  tier: "daring",
  fits: ["tech", "first-job"],
  summary: "The name and headings are reversed labels, like strips from a label maker; for makers and ops people.",
  head: "underbar",
  body: "one",
  section: "tab",
  entry: "rule",
  tags: "mono",
  bullet: "square",
  pairs: [
    ["IBM Plex Mono", "Work Sans"],
    ["Space Grotesk", "Instrument Sans"],
    ["IBM Plex Mono", "Source Serif 4"],
  ],
  colours: [
    ["#0e1b22", "#0e7a6b"],
    ["#1b1d2b", "#5b52d4"],
    ["#241a14", "#c4510c"],
    ["#10241a", "#1a8744"],
    ["#26122b", "#a3279b"],
    ["#1a2230", "#1f6fc9"],
  ],
  size: 13.5,
  css: `--l-bul: 2px; --l-ent: 8px; --l-sec: 14px; line-height: 1.38; --l-size: 13.5px;
  --l-pad: 54px;
  .r-name { display: inline; padding: 3px 16px; background: var(--r-primary); color: #fff; font-size: calc(46px * var(--l-nm)); font-weight: 600; letter-spacing: -0.03em; box-decoration-break: clone; -webkit-box-decoration-break: clone; margin-inline-start: -14px; }
  .r-role { margin-block-start: 14px; font-family: var(--r-head); font-size: 14.5px; font-weight: 500; color: var(--r-secondary); }
  .r-heading { display: block; inline-size: fit-content; padding: 4px 14px; font-family: var(--r-head); font-size: 12.7px; font-weight: 600; letter-spacing: 0.04em; box-shadow: inset 0 0 0 3px var(--r-primary), inset 0 0 0 4px #fff; break-inside: avoid; margin-inline-start: -14px; margin-block-end: calc(var(--l-hd) + 4px); }
  .r-skill { font-size: 1em; }
  &[dir="rtl"] .r-skill { font-family: inherit; }`,
});
