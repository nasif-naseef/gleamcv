import { defineLook } from "../record";

export default defineLook({
  id: "totem",
  name: "Totem",
  tier: "daring",
  fits: ["creative", "tech"],
  summary: "A thick colour bar runs down the left of every page like a pole, and the name and every section hang from it.",
  head: "plain",
  body: "one",
  section: "plain",
  entry: "stack",
  tags: "dots",
  bullet: "square",
  pairs: [
    ["Barlow Condensed", "Work Sans"],
    ["Mona Sans", "Instrument Sans"],
    ["Archivo", "Source Serif 4"],
  ],
  colours: [
    ["#17213a", "#2166d0"],
    ["#10302b", "#0f8a73"],
    ["#34163a", "#a82fa8"],
    ["#3a1c14", "#c8420a"],
    ["#2a2a12", "#8a7a00"],
    ["#1c1c24", "#d03050"],
  ],
  size: 13.5,
  css: `--l-size: 13.5px;
  --l-sec: 16px;
  --l-ent: 9px;
  --l-hd: 6px;
  --l-pad: 50px;
  line-height: 1.4;
  header, .r-contacts, .r-section { margin-inline: 0; padding-inline: 30px 0; border-inline-start: 16px solid var(--r-secondary); }
  header { padding-block-end: 4px; }
  .r-contacts { margin-block: 0; padding-block-end: 22px; }
  .r-col { gap: 0; }
  .r-section { padding-block-end: calc(var(--l-sec) - 6px); }
  .r-name { font-size: calc(58px * var(--l-nm)); font-weight: 800; line-height: 0.95; letter-spacing: -0.035em; }
  .r-role { font-size: 19px; font-weight: 700; color: var(--r-secondary); }
  .r-heading { font-size: 23px; font-weight: 800; letter-spacing: -0.02em; }`,
});
