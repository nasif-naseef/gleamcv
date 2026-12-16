import { defineLook } from "../record";

export default defineLook({
  id: "binder",
  name: "Binder",
  tier: "safe",
  fits: ["first-job", "next-job", "tech"],
  summary: "The work in the main column, and a tinted column on the left for skills, school and awards.",
  head: "plain",
  body: "tint",
  section: "rule-under",
  entry: "stack",
  tags: "list",
  bullet: "dot",
  pairs: [
    ["Libre Franklin", "Libre Franklin"],
    ["Source Serif 4", "Work Sans"],
    ["Archivo", "Atkinson Hyperlegible"],
  ],
  colours: [
    ["#23603a", "#3f8359"],
    ["#1f4e79", "#3d78ad"],
    ["#7f1e30", "#a04353"],
    ["#444e5e", "#5f6a7a"],
    ["#6a3975", "#83548e"],
    ["#8a4a10", "#a9641f"],
  ],
  size: 14.8,
  css: `--l-pad: 50px; --l-to: left;
  --l-side: 190px; --l-colgap: 46px;
  --l-sec: 31px; --l-ent: 28px; --l-bul: 6px;
  line-height: 1.64;
  &[dir="rtl"] { --l-to: right; }
  .r-body { grid-template-columns: var(--l-side) minmax(0, 1fr); }
  .r-main { grid-column: 2; }
  .r-side { grid-column: 1; }
  .r-name { font-size: calc(46px * var(--l-nm)); font-weight: 700; }
  .r-heading { font-size: 15px; }
  .r-main { font-size: 1.12em; }`,
});
