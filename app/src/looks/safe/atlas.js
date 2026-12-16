import { defineLook } from "../record";

export default defineLook({
  id: "atlas",
  name: "Atlas",
  tier: "safe",
  fits: ["long-career","tech","formal"],
  summary: "A small name and one-line entries, so a long career fits on fewer pages.",
  head: "compact",
  body: "one",
  section: "rule-under",
  entry: "compact-row",
  tags: "dots",
  bullet: "dash",
  pairs: [
    ["IBM Plex Sans","IBM Plex Sans"],
    ["Archivo","Atkinson Hyperlegible"],
    ["Instrument Sans","Work Sans"],
  ],
  colours: [
    ["#00437f","#2766a1"],
    ["#005459","#1d7074"],
    ["#784e00","#9b7233"],
    ["#7f1e30","#9d404c"],
    ["#2c2e33","#53555b"],
    ["#365b1e","#53783e"],
  ],
  size: 14.2,
  css: `--l-pad: 52px; --l-sec: 24px; --l-ent: 12px; line-height: 1.5;
  .r-heading { font-size: 14px; }
  .r-section > .r-heading { border-block-end-color: var(--r-primary); }
  .r-dates { font-size: 0.9em; }`,
});
