import { defineLook } from "../record";

export default defineLook({
  id: "strip",
  name: "Strip",
  tier: "daring",
  fits: ["creative", "next-job"],
  summary: "Each date sits in a film frame with sprocket holes, and the frames stack into a strip down the left.",
  head: "plain",
  body: "one",
  section: "plain",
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
  size: 13.5,
  css: `--l-size: 13.5px;
  --l-sec: 8px;
  --l-ent: 4px;
  --l-hd: 6px;
  --l-pad: 47px;
  --l-date: 168px;
  .r-items { gap: 2px; }
  .r-name { font-size: calc(38px * var(--l-nm)); font-weight: 800; line-height: 1; letter-spacing: -0.03em; }
  .r-role { font-size: 18px; font-weight: 600; color: var(--r-secondary); }
  .r-dates { align-self: start; padding: 1px 6px; font-size: 0.94em; inline-size: 100%; box-sizing: border-box; border-inline: 9px solid transparent; background: linear-gradient(var(--l-tint), var(--l-tint)) padding-box, repeating-linear-gradient(180deg, var(--l-ink) 0 5px, #fff 5px 9px) border-box; color: var(--l-ink); font-weight: 700; text-align: center; line-height: 1.25; }
  .r-items > article { column-gap: 18px; padding-block-end: 2px; }
  .r-heading { font-size: 19px; font-weight: 800; letter-spacing: -0.02em; padding-block-end: 3px; border-block-end: 3px solid var(--l-ink); }`,
});
