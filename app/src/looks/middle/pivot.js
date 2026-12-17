import { defineLook } from "../record";

export default defineLook({
  id: "pivot",
  name: "Pivot",
  tier: "middle",
  fits: ["tech", "next-job"],
  summary: "A very large plain name with a pale column of facts and solid blocks for section names.",
  head: "plain",
  body: "split",
  section: "tab",
  entry: "stack",
  tags: "run",
  bullet: "chevron",
  pairs: [
    ["Space Grotesk", "Instrument Sans"],
    ["Mona Sans", "Work Sans"],
    ["Archivo", "Literata"],
  ],
  colours: [
    ["#365b1e", "#53783e"],
    ["#9e2d52", "#b94d6c"],
    ["#7e4b00", "#a16e2b"],
    ["#662162", "#894684"],
    ["#343843", "#595d69"],
    ["#393f9d", "#535eb9"],
  ],
  size: 15,
  css: `--l-size: 15px; line-height: 1.64; --l-pad: 52px; --l-side: 204px; --l-sec: 42px; --l-ent: 30px;
  .r-name { font-size: calc(74px * var(--l-nm)); font-weight: 500; letter-spacing: -0.03em; }
  .r-role { font-size: 21px; }
  .r-heading { font-size: 14.5px; }`,
});
