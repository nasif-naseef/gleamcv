import { defineLook } from "../record";

export default defineLook({
  id: "query",
  name: "Query",
  tier: "daring",
  fits: ["tech", "next-job"],
  summary: "Section names set big and bold above their answers, with a small name; for researchers in startups.",
  head: "compact",
  body: "side-end",
  section: "plain",
  entry: "date-under",
  tags: "dots",
  bullet: "diamond",
  pairs: [
    ["Mona Sans", "Instrument Sans"],
    ["Archivo", "Source Serif 4"],
    ["Libre Franklin", "Literata"],
  ],
  colours: [
    ["#17213a", "#2166d0"],
    ["#10302b", "#0f8a73"],
    ["#34163a", "#a82fa8"],
    ["#3a1c14", "#c8420a"],
    ["#2a2a12", "#8a7a00"],
    ["#1c1c24", "#d03050"],
  ],
  size: 13.7,
  css: `--l-pad: 54px;
  --l-side: 184px;
  .r-main .r-heading { font-size: 32px; font-weight: 800; letter-spacing: -0.035em; line-height: 1.05; color: var(--r-primary); margin-block-end: 12px; }
  .r-side .r-heading { font-size: 20px; font-weight: 800; letter-spacing: -0.03em; color: var(--r-primary); }
  .r-name { font-size: calc(30px * var(--l-nm)); }`,
});
