import { defineLook } from "../record";

export default defineLook({
  id: "compass",
  name: "Compass",
  tier: "safe",
  fits: ["first-job","care","creative"],
  summary: "A round portrait before the name, for people who want their photo on the page.",
  head: "photo-start",
  body: "one",
  section: "run-in",
  entry: "date-under",
  tags: "run",
  bullet: "dot",
  pairs: [
    ["Instrument Sans","Instrument Sans"],
    ["Archivo","Source Serif 4"],
    ["Work Sans","Atkinson Hyperlegible"],
  ],
  colours: [
    ["#005459","#1d7074"],
    ["#393f9d","#535eb9"],
    ["#934319","#aa5c37"],
    ["#982f49","#b04b60"],
    ["#08633d","#307954"],
    ["#444e5e","#5f6a7a"],
  ],
  size: 13.8,
  css: `--l-sec: 18px; --l-ent: 11px; --l-hd: 7px; --l-bul: 2px; line-height: 1.42;
  --l-pad: 60px;
  .r-heading { font-size: 15.5px; }
  .r-contacts { padding-block-end: 14px; border-block-end: 5px solid var(--r-primary); }`,
});
