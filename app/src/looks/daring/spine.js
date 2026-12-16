import { defineLook } from "../record";

export default defineLook({
  id: "spine",
  name: "Spine",
  tier: "daring",
  fits: ["tech", "creative"],
  summary: "One thick bar runs down the name and every entry hangs from a line, giving the page a strong backbone.",
  head: "bar",
  body: "side-start",
  section: "plain",
  entry: "indent",
  tags: "run",
  bullet: "chevron",
  pairs: [
    ["Mona Sans", "Work Sans"],
    ["Libre Franklin", "Instrument Sans"],
    ["Archivo", "Atkinson Hyperlegible"],
  ],
  colours: [
    ["#1a1d29", "#e03c2d"],
    ["#0d2a2e", "#0c8c8c"],
    ["#2a1a2e", "#a63fb5"],
    ["#1d2a14", "#4a8a14"],
    ["#2e1f10", "#c8600a"],
    ["#14203a", "#2d5fd8"],
  ],
  size: 13.7,
  css: `--l-pad: 54px;
  --l-side: 180px;
  .r-ident { border-inline-start-width: 16px; padding-inline-start: 20px; }
  .r-name { font-size: calc(56px * var(--l-nm)); font-weight: 800; line-height: 0.96; letter-spacing: -0.035em; }
  .r-role { font-size: 19px; }
  .r-heading { font-size: 17px; font-weight: 800; color: var(--l-ink); }
  .r-items > article { border-inline-start-width: 5px; border-inline-start-color: var(--r-secondary); padding-inline-start: 18px; }
  .r-side .r-items > article { border: 0; padding: 0; }`,
});
