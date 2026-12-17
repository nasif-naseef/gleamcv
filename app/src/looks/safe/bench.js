import { defineLook } from "../record";

export default defineLook({
  id: "bench",
  name: "Bench",
  tier: "safe",
  fits: ["tech", "next-job", "first-job"],
  summary: "A heavy wide name on the left and the role on the right, then jobs set on a single line each.",
  head: "lead-line",
  body: "one",
  section: "bar",
  entry: "compact-row",
  tags: "outline",
  bullet: "chevron",
  pairs: [
    ["Archivo", "Archivo"],
    ["Mona Sans", "IBM Plex Sans"],
    ["Space Grotesk", "Work Sans"],
  ],
  colours: [
    ["#3c3f9a", "#5a60b8"],
    ["#1f4e79", "#3d78ad"],
    ["#23603a", "#3f8359"],
    ["#444e5e", "#5f6a7a"],
    ["#6a3975", "#83548e"],
    ["#8a4a10", "#a9641f"],
  ],
  size: 13.9,
  css: `--l-pad: 52px; --l-sec: 17px; --l-ent: 11px; --l-date: 112px;
  .r-name { font-size: calc(56px * var(--l-nm)); font-weight: 800; letter-spacing: -0.045em; }
  .r-role { font-size: 17px; font-weight: 600; }
  .r-heading { font-size: 16px; }
  .r-body { margin-block-start: 22px; }`,
});
