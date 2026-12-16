import { defineLook } from "../record";

export default defineLook({
  id: "band",
  name: "Band",
  tier: "middle",
  fits: ["first-job", "creative"],
  summary: "A strong coloured head, large plain headings and tinted skills; made for a first resume.",
  head: "band",
  body: "one",
  section: "big",
  entry: "stack",
  tags: "tinted",
  bullet: "square",
  pairs: [
    ["Libre Franklin", "Libre Franklin"],
    ["Archivo", "Work Sans"],
    ["Libre Franklin", "IBM Plex Serif"],
  ],
  colours: [
    ["#00437f", "#2766a1"],
    ["#005136", "#297257"],
    ["#662162", "#894684"],
    ["#831826", "#a84348"],
    ["#005366", "#127285"],
    ["#343843", "#595d69"],
  ],
  size: 13.7,
  css: `--l-pad: 52px;
  --l-sec: 14px;
  --l-ent: 10px;
  --l-hd: 6px;
  .r-name { font-size: calc(54px * var(--l-nm)); letter-spacing: -0.04em; }
  .r-role { font-size: 18px; }
  header { padding-block-end: 20px; }
  header:has(+ .r-contacts) { padding-block-end: 10px; }
  .r-contacts { padding-block-end: 18px; }
  .r-body { margin-block-start: 18px; }
  .r-heading { font-size: 19px; }`,
});
