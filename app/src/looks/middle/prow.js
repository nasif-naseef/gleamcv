import { defineLook } from "../record";

export default defineLook({
  id: "prow",
  name: "Prow",
  tier: "middle",
  fits: ["first-job", "tech"],
  summary: "A pale name card over a wide rail of section names, each job ruled off with larger titles.",
  head: "tint",
  body: "rail",
  section: "plain",
  entry: "rule",
  tags: "dots",
  bullet: "chevron",
  pairs: [
    ["Work Sans", "Work Sans"],
    ["Newsreader", "Literata"],
    ["Libre Franklin", "Atkinson Hyperlegible"],
  ],
  colours: [
    ["#005136", "#297257"],
    ["#005366", "#127285"],
    ["#784e00", "#9b7233"],
    ["#973023", "#b24e40"],
    ["#15632f", "#3c7f4d"],
    ["#00437f", "#2766a1"],
  ],
  size: 13.8,
  css: `line-height: 1.42; --l-pad: 50px; --l-rail: 160px; --l-railgap: 28px; --l-sec: 16px; --l-ent: 11px;
  header, .r-contacts { background: var(--l-tint-2); }
  .r-name { font-size: calc(60px * var(--l-nm)); }
  .r-role { font-size: 19px; }
  .r-heading { font-size: 15px; background: var(--l-tint-2); padding: 3px 10px; inline-size: fit-content; block-size: fit-content; }
  header { border-block-end: 10px solid var(--r-secondary); }`,
});
