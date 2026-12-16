import { defineLook } from "../record";

export default defineLook({
  id: "zenith",
  name: "Zenith",
  tier: "daring",
  fits: ["creative", "formal"],
  summary: "A very large, light name on the centre line with space around it; calm, tall and confident.",
  head: "centred",
  body: "one",
  section: "lined",
  entry: "rule",
  tags: "dots",
  bullet: "dot",
  pairs: [
    ["Instrument Serif", "Instrument Sans"],
    ["Newsreader", "Work Sans"],
    ["Fraunces", "Source Serif 4"],
  ],
  colours: [
    ["#1c1c1c", "#9e2b25"],
    ["#1a2233", "#2b5fa8"],
    ["#2a1d28", "#a03a78"],
    ["#1b2a22", "#2f7d57"],
    ["#2b2418", "#a3701a"],
    ["#222127", "#5b4bb3"],
  ],
  size: 13.7,
  css: `--l-sec: 12px; --l-bul: 2px; --l-hd: 5px; --l-ent: 9px; line-height: 1.36; --l-pad: 64px;
  header { padding-block: 14px 4px; }
  .r-name { font-size: calc(72px * var(--l-nm)); font-weight: 400; letter-spacing: -0.03em; }
  .r-role { font-size: 15px; font-weight: 500; letter-spacing: 0.06em; color: var(--r-secondary); margin-block-start: 14px; }
  .r-summary { font-size: 1.06em; margin-block-start: 12px; font-style: italic; }
  .r-contacts { margin-block-start: 14px; }
  .r-contacts li + li::before { content: ""; display: inline-block; inline-size: 4px; block-size: 4px; margin-inline-end: 20px; vertical-align: middle; background: var(--r-secondary); }
  .r-contacts { gap: 2px 20px; }
  .r-heading { font-size: 22px; font-weight: 400; font-style: normal; }
  .r-item-title { font-weight: 600; }
  .r-items { gap: 0; }`,
});
