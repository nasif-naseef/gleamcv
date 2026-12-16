import { defineLook } from "../record";

export default defineLook({
  id: "strip",
  name: "Strip",
  tier: "daring",
  fits: ["creative", "next-job"],
  summary: "Each date sits in a film frame with sprocket holes, and the frames stack into a strip down the left.",
  head: "plain",
  body: "one",
  section: "rule-above",
  entry: "dates-start",
  tags: "dots",
  bullet: "chevron",
  pairs: [
    ["Barlow Condensed", "Work Sans"],
    ["Space Grotesk", "Source Serif 4"],
    ["Archivo", "Instrument Sans"],
  ],
  colours: [
    ["#161616", "#e0451f"],
    ["#0f2a3d", "#0d77b5"],
    ["#2b1636", "#a6309b"],
    ["#14301f", "#1d8348"],
    ["#33210a", "#c26a00"],
    ["#1a1d3a", "#4a54d6"],
  ],
  size: 13.7,
  css: `--l-pad: 56px;
  --l-date: 124px;
  .r-items { gap: 6px; }
  .r-name { font-size: calc(54px * var(--l-nm)); font-weight: 800; line-height: 1; letter-spacing: -0.03em; }
  .r-role { font-size: 18px; font-weight: 600; color: var(--r-secondary); }
  .r-dates { align-self: start; padding: 5px 8px; border-inline: 3px solid var(--l-ink); border-block: 7px dotted var(--l-ink); background: var(--l-tint); color: var(--l-ink); font-weight: 700; text-align: center; line-height: 1.25; }
  .r-items > article { column-gap: 24px; padding-block-end: 8px; }
  .r-heading { font-size: 17px; }`,
});
