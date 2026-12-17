import { defineLook } from "../record";

export default defineLook({
  id: "eaves",
  name: "Eaves",
  tier: "safe",
  fits: ["next-job","tech","care"],
  summary: "A plain main column and a plain side column, divided by a single hairline.",
  head: "plain",
  body: "split",
  section: "run-in",
  entry: "date-under",
  tags: "run",
  bullet: "chevron",
  pairs: [
    ["Mona Sans","Instrument Sans"],
    ["Literata","Literata"],
    ["Work Sans","Archivo"],
  ],
  colours: [
    ["#393f9d","#535eb9"],
    ["#08633d","#307954"],
    ["#784e00","#9b7233"],
    ["#982f49","#b04b60"],
    ["#444e5e","#5f6a7a"],
    ["#005459","#1d7074"],
  ],
  size: 15,
  css: `--l-pad: 54px; --l-sec: 42px; --l-ent: 36px; --l-bul: 6px; line-height: 1.68;
  --l-side: 216px;
  .r-name { font-size: calc(52px * var(--l-nm)); }
  .r-heading { font-size: 14.5px; }
  .r-side { padding-inline-start: 24px; border-inline-start: 6px solid var(--r-primary); margin-inline-start: -24px; }
  .r-main { font-size: 1.14em; }`,
});
