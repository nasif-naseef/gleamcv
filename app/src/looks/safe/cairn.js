import { defineLook } from "../record";

export default defineLook({
  id: "cairn",
  name: "Cairn",
  tier: "safe",
  fits: ["tech", "creative", "next-job"],
  summary: "A tall portrait beside the name, a plain side column set off by one line, and no colour beyond the headings.",
  head: "plain",
  body: "split",
  section: "run-in",
  entry: "stack",
  tags: "list",
  bullet: "chevron",
  pairs: [
    ["Barlow Condensed", "Source Serif 4"],
    ["Mona Sans", "Instrument Sans"],
    ["Archivo", "Work Sans"],
  ],
  colours: [
    ["#3b4a1a", "#65792f"],
    ["#1f4e79", "#3d78ad"],
    ["#23603a", "#3f8359"],
    ["#444e5e", "#5f6a7a"],
    ["#6a3975", "#83548e"],
    ["#8a4a10", "#a9641f"],
  ],
  size: 14.6,
  css: `--l-pad: 54px; --l-side: 188px; --l-colgap: 40px;
  --l-sec: 41px; --l-ent: 28px; --l-bul: 5px; line-height: 1.6;
  .r-header { align-items: flex-start; justify-content: space-between; gap: 24px; }
  .r-photo { order: 2; width: 94px; height: 124px; border-radius: 3px; object-fit: cover; }
  .r-name { font-size: calc(60px * var(--l-nm)); font-weight: 700; letter-spacing: -0.01em; }
  .r-role { font-size: 21px; font-weight: 600; }
  .r-heading { font-size: 16px; }
  .r-main { font-size: 1.1em; }`,
});
