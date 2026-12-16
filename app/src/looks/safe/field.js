import { defineLook } from "../record";

export default defineLook({
  id: "field",
  name: "Field",
  tier: "safe",
  fits: ["tech", "academic", "next-job"],
  summary: "Skills read as a plain table beside small capital labels, with dates in a column of their own.",
  head: "aligned",
  body: "one",
  section: "caps",
  entry: "dates-start",
  tags: "columns",
  bullet: "plain",
  pairs: [
    ["Space Grotesk", "Instrument Sans"],
    ["IBM Plex Sans", "IBM Plex Sans"],
    ["Work Sans", "Atkinson Hyperlegible"],
  ],
  colours: [
    ["#0f5d5a", "#2b8580"],
    ["#1f4e79", "#3d78ad"],
    ["#23603a", "#3f8359"],
    ["#444e5e", "#5f6a7a"],
    ["#6a3975", "#83548e"],
    ["#8a4a10", "#a9641f"],
  ],
  size: 13.9,
  css: `--l-pad: 58px; --l-rail: 126px; --l-railgap: 26px;
  --l-sec: 10px; --l-ent: 7px; --l-hd: 5px; --l-date: 122px;
  .r-heading { font-size: 12.8px; } line-height: 1.36;
  .r-name { font-size: calc(40px * var(--l-nm)); font-weight: 600; }
  .r-body { margin-block-start: 14px; }
  .r-section > .r-heading { margin-block-end: 8px; }
  .r-section:has(.r-skills) { background: var(--l-tint); padding: 8px 14px 9px; margin-inline-start: 0; }`,
});
