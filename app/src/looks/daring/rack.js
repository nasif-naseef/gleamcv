import { defineLook } from "../record";

export default defineLook({
  id: "rack",
  name: "Rack",
  tier: "daring",
  fits: ["creative", "next-job"],
  summary: "The head sits on a strong coloured card, and each section runs out to the edge of the page.",
  head: "tint",
  body: "one",
  section: "run-in",
  entry: "dates-start",
  tags: "dots",
  bullet: "dot",
  pairs: [
    ["Mona Sans", "Instrument Sans"],
    ["Fraunces", "Work Sans"],
    ["Libre Franklin", "Source Serif 4"],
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
  css: `--l-bul: 2px; --l-hd: 5px; --l-ent: 9px; --l-sec: 16px; line-height: 1.36; --l-pad: 54px;
  header, .r-contacts { background: var(--l-tint-2); margin-inline: -30px; padding-inline: 30px; }
  header { border-inline-start: 0; padding-block: 20px 14px; border-block-start: 10px solid var(--r-secondary); border-radius: 0; }
  header:not(:has(+ .r-contacts)) { border-radius: 0; }
  .r-contacts { padding-block-end: 16px; border-radius: 0; }
  .r-name { font-size: calc(50px * var(--l-nm)); font-weight: 800; letter-spacing: -0.04em; color: var(--r-primary); }
  .r-role { font-size: 20px; font-weight: 600; color: var(--l-ink); }
  .r-heading { font-size: 20px; }
  .r-heading::after { block-size: 3px; opacity: 1; }`,
});
