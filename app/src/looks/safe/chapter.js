import { defineLook } from "../record";

export default defineLook({
  id: "chapter",
  name: "Chapter",
  tier: "safe",
  fits: ["care", "formal", "next-job"],
  summary: "A deep coloured band holds a large book-style name, with section names in a slim left column.",
  head: "band",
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
  css: `--l-pad: 56px; --l-rail: 138px; --l-railgap: 28px;
  --l-sec: 20px; --l-ent: 13px; --l-hd: 7px; line-height: 1.48;
  .r-name { font-size: calc(60px * var(--l-nm)); font-weight: 500; letter-spacing: -0.03em; }
  .r-role { font-size: 20px; }
  .r-photo { width: 112px; height: 112px; }
  .r-body { margin-block-start: 24px; }
  .r-heading { font-size: 19px; font-weight: 500; line-height: 1.2; margin: 0; }`,
});
