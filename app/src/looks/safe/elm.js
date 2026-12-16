import { defineLook } from "../record";

export default defineLook({
  id: "elm",
  name: "Elm",
  tier: "safe",
  fits: ["next-job", "academic", "care"],
  summary: "Section names sit between two thin lines on a bookish serif page, with room for a small square portrait.",
  head: "lead-line",
  body: "one",
  section: "lined",
  entry: "rule",
  tags: "dots",
  bullet: "diamond",
  pairs: [
    ["Literata", "Literata"],
    ["Source Serif 4", "IBM Plex Sans"],
    ["EB Garamond", "Work Sans"],
  ],
  colours: [
    ["#1a3c5e", "#38668f"],
    ["#1f4e79", "#3d78ad"],
    ["#23603a", "#3f8359"],
    ["#444e5e", "#5f6a7a"],
    ["#6a3975", "#83548e"],
    ["#8a4a10", "#a9641f"],
  ],
  size: 14,
  css: `--l-pad: 60px; --l-sec: 22px; --l-ent: 12px; line-height: 1.5;
  .r-photo { width: 72px; height: 72px; border-radius: 3px; }
  .r-name { font-size: calc(40px * var(--l-nm)); font-weight: 500; }
  .r-role { font-size: 16px; }
  .r-body { margin-block-start: 20px; }`,
});
