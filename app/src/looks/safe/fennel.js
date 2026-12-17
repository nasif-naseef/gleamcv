import { defineLook } from "../record";

export default defineLook({
  id: "fennel",
  name: "Fennel",
  tier: "safe",
  fits: ["next-job", "creative", "formal"],
  summary: "A deep ink name in a bold serif, a thick rule, and a slim end column for the quick facts.",
  head: "aligned",
  body: "side-end",
  section: "bar",
  entry: "stack",
  tags: "run",
  bullet: "dash",
  pairs: [
    ["Fraunces", "Instrument Sans"],
    ["Newsreader", "Work Sans"],
    ["Source Serif 4", "Libre Franklin"],
  ],
  colours: [
    ["#5a1f2e", "#8c3f52"],
    ["#1f4e79", "#3d78ad"],
    ["#23603a", "#3f8359"],
    ["#444e5e", "#5f6a7a"],
    ["#6a3975", "#83548e"],
    ["#8a4a10", "#a9641f"],
  ],
  size: 14.2,
  css: `--l-pad: 56px; --l-side: 220px; --l-colgap: 36px; --l-gut: 0px;
  --l-sec: 42px; --l-ent: 28px; line-height: 1.54;
  .r-name { font-size: calc(58px * var(--l-nm)); font-weight: 700; letter-spacing: -0.03em; line-height: 0.98; }
  .r-role { font-size: 19px; }
  .r-contacts { margin-block-start: 14px; padding-block-start: 12px; border-block-start: 5px solid var(--r-primary); }
  .r-body { margin-block-start: 22px; }
  .r-main { font-size: 1.22em; }`,
});
