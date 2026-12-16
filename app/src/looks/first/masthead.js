import { defineLook } from "../record";

export default defineLook({
  id: "masthead",
  name: "Masthead",
  tier: "safe",
  fits: ["long-career", "formal", "academic"],
  summary: "A centred serif page for long careers and formal fields.",
  head: "centred",
  body: "one",
  section: "lined",
  entry: "stack",
  tags: "run",
  bullet: "dot",
  pairs: [
    ["Source Serif 4", "Source Serif 4"],
    ["Fraunces", "Newsreader"],
    ["Source Serif 4", "Libre Franklin"],
  ],
  colours: [
    ["#183356", "#2e496b"],
    ["#7f1e30", "#9d404c"],
    ["#1d4e2b", "#3c6a46"],
    ["#2c2e33", "#53555b"],
    ["#542a57", "#704672"],
    ["#005459", "#1d7074"],
  ],
  size: 13.8,
  css: `--l-pad: 66px;
  --l-sec: 16px;
  --l-ent: 10px;
  --l-hd: 6px;
  .r-name { font-size: calc(48px * var(--l-nm)); font-weight: 400; letter-spacing: -0.03em; }
  .r-role { margin-block-start: 8px; font-size: 17px; color: var(--r-primary); letter-spacing: 0.01em; }
  .r-summary { margin-block-start: 12px; max-inline-size: 64ch; }
  .r-contacts { margin-block: 10px 0; padding-block: 11px 12px; border-block: 1px solid var(--l-rule); }
  .r-body { margin-block-start: 6px; }
  .r-heading { font-size: 14.5px; letter-spacing: 0.03em; }
  .r-skills { justify-content: center; }
  .r-section { text-align: start; }`,
});
