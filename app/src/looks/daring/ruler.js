import { defineLook } from "../record";

export default defineLook({
  id: "ruler",
  name: "Ruler",
  tier: "daring",
  fits: ["creative", "tech"],
  summary: "A measuring-tape scale of tick marks runs under the head once, for product and industrial designers.",
  head: "plain",
  body: "one",
  section: "rule-under",
  entry: "stack",
  tags: "run",
  bullet: "dash",
  pairs: [
    ["Space Grotesk", "Work Sans"],
    ["Archivo", "Instrument Sans"],
    ["IBM Plex Sans", "Literata"],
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
  css: `--l-sec: 11px; --l-bul: 2px; --l-hd: 5px; --l-ent: 9px; line-height: 1.36; --l-pad: 56px;
  .r-name { font-size: calc(52px * var(--l-nm)); font-weight: 700; letter-spacing: -0.04em; }
  .r-role { font-size: 17px; font-weight: 600; color: var(--r-secondary); }
  .r-heading { font-size: 17px; }
  header::after { content: ""; display: block; block-size: 14px; margin-block-start: 14px; background: linear-gradient(var(--l-ink), var(--l-ink)) 0 100% / 100% 2px no-repeat, repeating-linear-gradient(to right, var(--l-ink) 0 1.5px, transparent 1.5px 48px) 0 100% / 100% 14px no-repeat, repeating-linear-gradient(to right, var(--l-ink) 0 1px, transparent 1px 8px) 0 100% / 100% 7px no-repeat; }`,
});
