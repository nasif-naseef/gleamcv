import { defineLook } from "../record";

export default defineLook({
  id: "slab",
  name: "Slab",
  tier: "daring",
  fits: ["creative", "long-career"],
  summary: "A heavy serif name between thick rules, like a newspaper's front page, with a side column for the facts.",
  head: "rules",
  body: "side-end",
  section: "big",
  entry: "rule",
  tags: "list",
  bullet: "square",
  pairs: [
    ["Fraunces", "Work Sans"],
    ["Newsreader", "Instrument Sans"],
    ["Source Serif 4", "Libre Franklin"],
  ],
  colours: [
    ["#1a1a1a", "#c4361f"],
    ["#14213d", "#b8860b"],
    ["#2a1a1a", "#8c1d2f"],
    ["#10261c", "#c05a00"],
    ["#1d1b2e", "#6a3fb0"],
    ["#202428", "#0b7a8c"],
  ],
  size: 13.7,
  css: `--l-bul: 2px; --l-ent: 8px; --l-sec: 14px; line-height: 1.38; --l-pad: 58px;
  --l-side: 200px;
  header { border-block-start: 8px solid var(--l-ink); border-block-end: 3px solid var(--l-ink); padding-block: 14px 16px; }
  .r-name { font-size: calc(66px * var(--l-nm)); font-weight: 700; letter-spacing: -0.035em; }
  .r-role { font-size: 19px; font-weight: 500; color: var(--r-secondary); }
  .r-heading { font-size: 22px; letter-spacing: -0.025em; }
  .r-item-title { font-family: var(--r-head); font-size: 1.12em; }`,
});
