import { defineLook } from "../record";

export default defineLook({
  id: "chapter",
  name: "Chapter",
  tier: "safe",
  fits: ["care", "formal", "next-job"],
  summary: "A round portrait and name at the top, section names in a slim left column, all in one soft serif.",
  head: "photo-start",
  body: "rail",
  section: "plain",
  entry: "stack",
  tags: "dots",
  bullet: "dot",
  pairs: [
    ["Newsreader", "Newsreader"],
    ["Source Serif 4", "Source Serif 4"],
    ["Fraunces", "Literata"],
  ],
  colours: [
    ["#5c2f6b", "#7d4d8d"],
    ["#1f4e79", "#3d78ad"],
    ["#23603a", "#3f8359"],
    ["#444e5e", "#5f6a7a"],
    ["#6a3975", "#83548e"],
    ["#8a4a10", "#a9641f"],
  ],
  size: 14,
  css: `--l-pad: 56px; --l-rail: 150px; --l-railgap: 26px;
  --l-sec: 22px; --l-ent: 14px; --l-hd: 7px; line-height: 1.52;
  .r-header { gap: 26px; }
  .r-photo { width: 112px; height: 112px; }
  .r-name { font-size: calc(50px * var(--l-nm)); font-weight: 500; }
  .r-role { font-size: 18px; }
  .r-summary { border: 0; padding: 0; margin-block-start: 16px; }
  .r-body { margin-block-start: 18px; }
  .r-section { padding-block-start: 12px; border-block-start: 3px solid var(--r-secondary); }
  .r-heading { padding-block-start: 1px; font-size: 17px; font-weight: 600; margin: 0; }`,
});
