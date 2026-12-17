import { defineLook } from "../record";

export default defineLook({
  id: "swatch",
  name: "Swatch",
  tier: "daring",
  fits: ["creative", "next-job"],
  summary: "A row of colour blocks above the name, made from the page's own colours; for colour and brand designers.",
  head: "plain",
  body: "split",
  section: "rule-above",
  entry: "date-under",
  tags: "tinted",
  bullet: "square",
  pairs: [
    ["Mona Sans", "Instrument Sans"],
    ["Fraunces", "Work Sans"],
    ["Barlow Condensed", "Libre Franklin"],
  ],
  colours: [
    ["#17213a", "#2166d0"],
    ["#10302b", "#0f8a73"],
    ["#34163a", "#a82fa8"],
    ["#3a1c14", "#c8420a"],
    ["#2a2a12", "#8a7a00"],
    ["#1c1c24", "#d03050"],
  ],
  size: 13.7,
  css: `--l-ent: 16px; --l-sec: 24px; --l-pad: 54px;
  --l-side: 184px;
  header::before { content: ""; display: block; inline-size: 100%; max-inline-size: 330px; block-size: 28px; margin-block-end: 22px; background: linear-gradient(to right, var(--r-primary) 0 16.66%, var(--r-secondary) 0 33.33%, color-mix(in srgb, var(--r-secondary) 60%, #fff) 0 50%, color-mix(in srgb, var(--r-secondary) 28%, #fff) 0 66.66%, color-mix(in srgb, var(--r-primary) 35%, #fff) 0 83.33%, var(--l-tint-2) 0); }
  .r-name { font-size: calc(50px * var(--l-nm)); font-weight: 800; line-height: 0.98; letter-spacing: -0.04em; }
  .r-role { font-size: 18px; font-weight: 600; color: var(--l-ink); }
  .r-heading { font-size: 16px; color: var(--r-primary); }
  .r-main { font-size: 1.14em; }`,
});
