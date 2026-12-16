import { defineLook } from "../record";

export default defineLook({
  id: "volume",
  name: "Volume",
  tier: "daring",
  fits: ["creative", "long-career"],
  summary: "A double line like a book spine down the side column and a serif name set like a title; for authors.",
  head: "underbar",
  body: "side-start",
  section: "rule-under",
  entry: "stack",
  tags: "dots",
  bullet: "diamond",
  pairs: [
    ["Fraunces", "Source Serif 4"],
    ["EB Garamond", "Literata"],
    ["Instrument Serif", "Newsreader"],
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
  css: `--l-bul: 2px; --l-ent: 8px; --l-sec: 14px; line-height: 1.38; --l-pad: 54px;
  --l-side: 176px;
  --l-colgap: 42px;
  .r-side { padding-inline-end: 22px; border-inline-end: 12px double var(--r-primary); margin-inline-end: -22px; }
  .r-side .r-heading { font-size: 14px; }
  .r-name { font-size: calc(48px * var(--l-nm)); font-weight: 600; }
  .r-role { font-size: 17px; font-style: italic; }
  .r-ident::after { inline-size: 64px; block-size: 6px; }
  .r-heading { font-size: 16px; }`,
});
