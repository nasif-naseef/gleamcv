import { defineLook } from "../record";

export default defineLook({
  id: "stripe",
  name: "Stripe",
  tier: "daring",
  fits: ["creative", "next-job"],
  summary: "Each section opens with a full-width reversed strip, and the name and role share one big line.",
  head: "lead-line",
  body: "one",
  section: "tab",
  entry: "date-under",
  tags: "run",
  bullet: "dot",
  pairs: [
    ["Archivo", "Work Sans"],
    ["Libre Franklin", "Instrument Sans"],
    ["Mona Sans", "Source Serif 4"],
  ],
  colours: [
    ["#1c1f2e", "#d63b2b"],
    ["#0a2c47", "#1366c4"],
    ["#33153a", "#b3279e"],
    ["#0f3322", "#0f8a4b"],
    ["#3a2205", "#c56500"],
    ["#171a3d", "#4f46d9"],
  ],
  size: 13.5,
  css: `--l-bul: 2px; --l-ent: 8px; --l-sec: 14px; line-height: 1.38; --l-size: 13.5px;
  --l-pad: 54px;
  .r-name { font-size: calc(54px * var(--l-nm)); font-weight: 800; letter-spacing: -0.04em; }
  .r-role { font-size: 19px; font-weight: 600; }
  .r-heading { padding: 5px 14px; font-size: 15px; letter-spacing: 0; }
  .r-section { padding-block-start: 0; }
  .r-summary { font-size: 1.08em; }
  .r-item-title { font-size: 1.06em; }`,
});
