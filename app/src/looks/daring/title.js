import { defineLook } from "../record";

export default defineLook({
  id: "title",
  name: "Title",
  tier: "daring",
  fits: ["creative"],
  summary: "The head is a dark title card with the name huge in the middle, like the opening of a film.",
  head: "centred",
  body: "one",
  section: "caps",
  entry: "stack",
  tags: "run",
  bullet: "diamond",
  pairs: [
    ["Instrument Serif", "Instrument Sans"],
    ["Fraunces", "Source Serif 4"],
    ["Barlow Condensed", "Libre Franklin"],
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
  css: `--l-sec: 11px; --l-bul: 2px; --l-hd: 5px; --l-ent: 9px; line-height: 1.36; --l-pad: 52px;
  header, .r-contacts { margin-inline: 0; padding-inline: 34px; background: var(--r-primary); color: #fff; }
  header { padding-block: 22px 4px; }
  header:has(+ .r-contacts) { padding-block-end: 10px; }
  .r-contacts { margin-block-start: 0; padding-block: 0 18px; color: #ffffffd9; }
  .r-contacts a { color: #ffffffd9; }
  .r-name { color: #fff; font-size: calc(56px * var(--l-nm)); font-weight: 400; letter-spacing: -0.03em; }
  .r-role { color: #ffffffe6; font-size: 17px; margin-block-start: 14px; }
  .r-summary { color: #fff; font-style: italic; margin-block-start: 18px; }
  .r-body { margin-block-start: 22px; }
  .r-heading { font-size: 17px; font-weight: 700; letter-spacing: 0.02em; }`,
});
