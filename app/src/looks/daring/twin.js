import { defineLook } from "../record";

export default defineLook({
  id: "twin",
  name: "Twin",
  tier: "daring",
  fits: ["next-job", "long-career"],
  summary: "Two equal columns, with experience on one side and everything else on the other, divided by a thick line.",
  head: "centred",
  body: "split",
  section: "rule-under",
  entry: "date-under",
  tags: "run",
  bullet: "dash",
  pairs: [
    ["Space Grotesk", "Instrument Sans"],
    ["Fraunces", "Work Sans"],
    ["Archivo", "Literata"],
  ],
  colours: [
    ["#0e1b22", "#0e7a6b"],
    ["#1b1d2b", "#5b52d4"],
    ["#241a14", "#c4510c"],
    ["#10241a", "#1a8744"],
    ["#26122b", "#a3279b"],
    ["#1a2230", "#1f6fc9"],
  ],
  size: 13.7,
  css: `--l-ent: 16px; --l-sec: 24px; --l-pad: 50px;
  --l-side: minmax(0, 0.86fr);
  --l-colgap: 58px;
  header, .r-contacts { text-align: start; }
  .r-header, .r-contacts { justify-content: flex-start; }
  .r-summary { text-align: start; margin-inline: 0; }
  .r-name { font-size: calc(46px * var(--l-nm)); font-weight: 700; letter-spacing: -0.04em; }
  .r-side { border-inline-start: 6px solid var(--r-secondary); padding-inline-start: 29px; margin-inline-start: -32px; }
  .r-heading { font-size: 17px; }
  .r-main { font-size: 1.16em; }`,
});
