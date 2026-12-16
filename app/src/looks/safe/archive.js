import { defineLook } from "../record";

export default defineLook({
  id: "archive",
  name: "Archive",
  tier: "safe",
  fits: ["academic","formal","creative"],
  summary: "A bookish page with a centred head and entries that read like catalogue lines.",
  head: "centred",
  body: "one",
  section: "plain",
  entry: "date-under",
  tags: "dots",
  bullet: "dot",
  pairs: [
    ["EB Garamond","EB Garamond"],
    ["Fraunces","Literata"],
    ["Newsreader","Source Serif 4"],
  ],
  colours: [
    ["#7f1e30","#9d404c"],
    ["#183356","#2e496b"],
    ["#1d4e2b","#3c6a46"],
    ["#542a57","#704672"],
    ["#005459","#1d7074"],
    ["#2c2e33","#53555b"],
  ],
  size: 14.4,
  css: `--l-sec: 21px; --l-ent: 12px; --l-hd: 8px; --l-bul: 2px;
  --l-pad: 76px;
  .r-name { font-size: calc(52px * var(--l-nm)); }
  .r-role { font-style: italic; color: var(--r-primary); font-weight: 400; }
  .r-contacts { padding-block-end: 14px; border-block-end: 1px solid var(--l-rule); }
  .r-heading { font-size: 17px; font-style: italic; font-weight: 600; text-align: center; margin-block-start: 4px; }
  .r-section { text-align: start; }`,
});
