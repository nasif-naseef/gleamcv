import { defineLook } from "../record";

export default defineLook({
  id: "stair",
  name: "Stair",
  tier: "daring",
  fits: ["creative", "next-job"],
  summary: "Each section steps in a little further than the one before, so the page descends like a staircase.",
  head: "underbar",
  body: "one",
  section: "run-in",
  entry: "rule",
  tags: "run",
  bullet: "chevron",
  pairs: [
    ["Mona Sans", "Instrument Sans"],
    ["Archivo", "Source Serif 4"],
    ["Space Grotesk", "Work Sans"],
  ],
  colours: [
    ["#17213a", "#2166d0"],
    ["#10302b", "#0f8a73"],
    ["#34163a", "#a82fa8"],
    ["#3a1c14", "#c8420a"],
    ["#2a2a12", "#8a7a00"],
    ["#1c1c24", "#d03050"],
  ],
  size: 13.5,
  css: `--l-size: 13.5px;
  --l-sec: 16px;
  --l-ent: 9px;
  --l-hd: 6px;
  line-height: 1.4;
  --l-pad: 52px;
  .r-name { font-size: calc(56px * var(--l-nm)); font-weight: 800; letter-spacing: -0.04em; }
  .r-col > .r-section:nth-of-type(4n+2) { margin-inline-start: 36px; }
  .r-col > .r-section:nth-of-type(4n+3) { margin-inline-start: 72px; }
  .r-col > .r-section:nth-of-type(4n+4) { margin-inline-start: 108px; }
  .r-heading { font-size: 22px; font-weight: 800; }`,
});
