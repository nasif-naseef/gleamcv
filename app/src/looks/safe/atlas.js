import { defineLook } from "../record";

export default defineLook({
  id: "atlas",
  name: "Atlas",
  tier: "safe",
  fits: ["long-career","tech","formal"],
  summary: "Solid colour bars name each section, with one-line entries so a long career fits on fewer pages.",
  head: "compact",
  body: "one",
  section: "tab",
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
  css: `--l-pad: 52px; --l-sec: 18px; --l-ent: 12px; --l-hd: 8px; line-height: 1.48;
  .r-name { font-size: calc(34px * var(--l-nm)); }
  .r-contacts { border-block-end: 0; padding-block-end: 0; }
  .r-contacts li + li { border-inline-start: 0; padding-inline-start: 0; margin-inline-start: 16px; }
  .r-heading { font-size: 14px; padding: 4px 12px; }
  .r-dates { font-size: 0.9em; }`,
});
