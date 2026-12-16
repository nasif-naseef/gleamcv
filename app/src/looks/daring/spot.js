import { defineLook } from "../record";

export default defineLook({
  id: "spot",
  name: "Spot",
  tier: "daring",
  fits: ["creative", "first-job"],
  summary: "One big round dot of the accent colour sits behind the name; for brand and social media people.",
  head: "plain",
  body: "one",
  section: "big",
  entry: "stack",
  tags: "dots",
  bullet: "dot",
  pairs: [
    ["Mona Sans", "Work Sans"],
    ["Fraunces", "Instrument Sans"],
    ["Archivo", "Source Serif 4"],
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
  --l-sec: 16px;
  --l-ent: 10px;
  --l-hd: 6px;
  line-height: 1.4;
  --l-pad: 54px;
  header { min-block-size: 190px; }
  header::before { content: ""; display: block; inline-size: 190px; block-size: 190px; margin-block-end: -190px; margin-inline-start: -30px; border-radius: 50%; background: color-mix(in srgb, var(--r-secondary) 30%, #fff); }
  .r-ident { padding-block-start: 44px; }
  .r-summary { margin-block-start: 34px; }
  .r-photo { margin-block-start: 16px; }
  .r-name { font-size: calc(56px * var(--l-nm)); font-weight: 800; letter-spacing: -0.045em; }
  .r-role { font-size: 18px; font-weight: 600; }`,
});
