import { defineLook } from "../record";

export default defineLook({
  id: "pulse",
  name: "Pulse",
  tier: "middle",
  fits: ["long-career", "tech"],
  summary: "A double-ruled heavy name, and each section name on a pale strip across the page.",
  head: "rules",
  body: "one",
  section: "caps",
  entry: "inline",
  tags: "dots",
  bullet: "dash",
  pairs: [
    ["Libre Franklin", "IBM Plex Serif"],
    ["Archivo", "Source Serif 4"],
    ["Work Sans", "Literata"],
  ],
  colours: [
    ["#831826", "#a84348"],
    ["#0050a2", "#2569b8"],
    ["#365b1e", "#53783e"],
    ["#9e2d52", "#b94d6c"],
    ["#7e4b00", "#a16e2b"],
    ["#662162", "#894684"],
  ],
  size: 13.8,
  css: `--l-size: 13.8px; --l-pad: 56px; --l-sec: 14px; --l-ent: 8px; line-height: 1.42;
  .r-name { font-size: calc(60px * var(--l-nm)); font-weight: 800; letter-spacing: -0.04em; }
  .r-heading { font-size: 14px; background: var(--l-tint-2); padding: 5px 12px; margin-block-end: 2px; }`,
});
