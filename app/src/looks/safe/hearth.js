import { defineLook } from "../record";

export default defineLook({
  id: "hearth",
  name: "Hearth",
  tier: "safe",
  fits: ["formal", "care", "long-career"],
  summary: "A newspaper nameplate over a warm serif page, with a narrow column for skills and credentials.",
  head: "rules",
  body: "side-start",
  section: "rule-under",
  entry: "date-under",
  tags: "run",
  bullet: "square",
  pairs: [
    ["Fraunces", "Literata"],
    ["Source Serif 4", "Source Serif 4"],
    ["Newsreader", "Libre Franklin"],
  ],
  colours: [
    ["#8a3b12", "#a9552a"],
    ["#1f4e79", "#3d78ad"],
    ["#23603a", "#3f8359"],
    ["#444e5e", "#5f6a7a"],
    ["#6a3975", "#83548e"],
    ["#8a4a10", "#a9641f"],
  ],
  size: 14,
  css: `--l-pad: 54px; --l-side: 216px; --l-colgap: 36px;
  --l-sec: 27px; --l-ent: 18px; line-height: 1.46;
  header { text-align: center; padding-block: 18px 16px; }
  .r-header { justify-content: center; }
  .r-summary { margin-inline: auto; text-align: center; }
  .r-contacts { justify-content: center; }
  .r-name { font-size: calc(48px * var(--l-nm)); font-weight: 600; letter-spacing: -0.02em; }
  .r-role { font-size: 16px; }
  .r-body { margin-block-start: 22px; }
  .r-heading { font-size: 16px; }
  .r-main { font-size: 1.2em; line-height: 1.5; }`,
});
