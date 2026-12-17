import { defineLook } from "../record";

export default defineLook({
  id: "zine",
  name: "Zine",
  tier: "daring",
  fits: ["creative"],
  summary: "A cut and paste page: offset blocks with hard shadows and big mixed type; for artists and musicians.",
  head: "headline",
  body: "one",
  section: "tab",
  entry: "outlined",
  tags: "outline",
  bullet: "square",
  pairs: [
    ["Barlow Condensed", "Libre Franklin"],
    ["Fraunces", "Work Sans"],
    ["Mona Sans", "Source Serif 4"],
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
  css: `line-height: 1.28; --l-ent: 5px; --l-sec: 9px; --l-bul: 2px; --l-hd: 5px; --l-pad: 52px;
  .r-name { font-size: calc(40px * var(--l-nm)); }
  .r-role { display: inline-block; padding: 2px 12px; background: var(--l-tint-2); font-size: 17px; box-shadow: 4px 4px 0 var(--r-secondary); }
  .r-summary { margin-block-start: 8px; padding: 5px 12px; border: 2px solid var(--l-ink); box-shadow: 6px 6px 0 var(--r-secondary); }
  .r-contacts { border-block-start-width: 0; padding-block-start: 14px; margin-block-start: 8px; }
  .r-heading { box-shadow: 4px 4px 0 var(--r-secondary); inline-size: fit-content; margin-inline-start: 0; }
  .r-items > article { border: 2px solid var(--l-ink); border-radius: 0; box-shadow: 5px 5px 0 var(--l-hair); padding: 7px 12px; }
  .r-items { gap: 11px; }`,
});
