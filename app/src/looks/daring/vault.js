import { defineLook } from "../record";

export default defineLook({
  id: "vault",
  name: "Vault",
  tier: "daring",
  fits: ["formal", "tech"],
  summary: "A heavy rule above a weighty serif name, and a thick line over every section; for founders in law and finance.",
  head: "rules",
  body: "one",
  section: "rule-above",
  entry: "stack",
  tags: "dots",
  bullet: "square",
  pairs: [
    ["Fraunces", "Source Serif 4"],
    ["Newsreader", "Instrument Sans"],
    ["EB Garamond", "Libre Franklin"],
  ],
  colours: [
    ["#1c1c1c", "#9e2b25"],
    ["#1a2233", "#2b5fa8"],
    ["#2a1d28", "#a03a78"],
    ["#1b2a22", "#2f7d57"],
    ["#2b2418", "#a3701a"],
    ["#222127", "#5b4bb3"],
  ],
  size: 13.7,
  css: `--l-sec: 8px; --l-ent: 5px; --l-bul: 2px; --l-hd: 5px; line-height: 1.36; --l-pad: 38px;
  header { border-block-start: 9px solid var(--l-ink); border-block-end: 2px solid var(--l-ink); padding-block: 8px 6px; }
  .r-name { font-size: calc(38px * var(--l-nm)); font-weight: 700; letter-spacing: -0.025em; color: var(--l-ink); }
  .r-role { font-size: 18px; font-weight: 600; color: var(--r-secondary); }
  .r-section { border-block-start: 3px solid var(--l-ink); padding-block-start: 12px; }
  .r-heading { font-size: 20px; font-weight: 700; color: var(--l-ink); }
  .r-item-title { font-weight: 700; }`,
});
