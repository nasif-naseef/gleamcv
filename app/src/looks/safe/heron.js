import { defineLook } from "../record";

export default defineLook({
  id: "heron",
  name: "Heron",
  tier: "safe",
  fits: ["tech", "next-job", "creative"],
  summary: "A wide grotesque name, contacts set apart on the right, and each job ruled off like a ledger line.",
  head: "split",
  body: "one",
  section: "bar",
  entry: "rule",
  tags: "columns",
  bullet: "square",
  pairs: [
    ["Space Grotesk", "Instrument Sans"],
    ["Archivo", "IBM Plex Sans"],
    ["Mona Sans", "Work Sans"],
  ],
  colours: [
    ["#2f3a45", "#a8650a"],
    ["#1f4e79", "#3d78ad"],
    ["#23603a", "#3f8359"],
    ["#7f1e30", "#a04353"],
    ["#6a3975", "#83548e"],
    ["#444e5e", "#5f6a7a"],
  ],
  size: 13.9,
  css: `--l-pad: 52px; line-height: 1.4;
  --l-sec: 15px; --l-ent: 9px;
  .r-name { font-size: calc(46px * var(--l-nm)); font-weight: 700; letter-spacing: -0.04em; }
  .r-name { color: var(--r-primary); }
  .r-role { color: var(--l-ink); font-weight: 600; }
  .r-heading { font-size: 17px; color: var(--l-ink); }
  .r-contacts { font-size: 0.92em; }
  header { background: var(--l-tint-2); padding: 12px 18px; }`,
});
