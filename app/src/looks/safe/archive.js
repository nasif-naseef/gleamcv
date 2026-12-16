import { defineLook } from "../record";

export default defineLook({
  id: "archive",
  name: "Archive",
  tier: "safe",
  fits: ["formal", "academic", "long-career"],
  summary: "A very large fine serif name over a quiet page, with each job's dates and place in a narrow column.",
  head: "plain",
  body: "one",
  section: "caps",
  entry: "narrow-left",
  tags: "run",
  bullet: "dash",
  pairs: [
    ["Instrument Serif", "EB Garamond"],
    ["Newsreader", "Newsreader"],
    ["Fraunces", "Source Serif 4"],
  ],
  colours: [
    ["#7f1e30", "#9d404c"],
    ["#183356", "#2e496b"],
    ["#1d4e2b", "#3c6a46"],
    ["#2c2e33", "#53555b"],
    ["#542a57", "#704672"],
    ["#005459", "#1d7074"],
  ],
  size: 14.4,
  css: `--l-pad: 62px;
  --l-sec: 20px; --l-ent: 12px; --l-hd: 8px;
  --l-note: 0.25fr;
  line-height: 1.5;
  .r-name { font-size: calc(70px * var(--l-nm)); font-weight: 400; line-height: 0.95; letter-spacing: -0.025em; }
  .r-role { font-size: 19px; margin-block-start: 10px; }
  .r-summary { font-size: 1.08em; margin-block-start: 18px; }
  .r-contacts { margin-block-start: 16px; padding-block-start: 12px; border-block-start: 1px solid var(--l-rule); }
  .r-body { margin-block-start: 20px; }
  .r-item-title { font-size: 1.02em; }
  .r-heading { font-size: 12.8px; }
  header, .r-contacts { background: var(--l-tint); margin-inline: calc(-1 * var(--r-pad-x) / var(--r-zoom, 1)); padding-inline: calc(var(--r-pad-x) / var(--r-zoom, 1)); }
  header { padding-block-start: 16px; padding-block-end: 0; }
  .r-contacts { margin-block-start: 0; padding-block-start: 10px; padding-block-end: 16px; }`,
});
