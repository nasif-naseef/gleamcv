import { defineLook } from "../record";

export default defineLook({
  id: "needle",
  name: "Needle",
  tier: "middle",
  fits: ["first-job", "next-job"],
  summary: "Large ink section names in a left rail with a heavy rule over each, and the name and role on one line.",
  head: "lead-line",
  body: "rail",
  section: "big",
  entry: "stack",
  tags: "run",
  bullet: "square",
  pairs: [
    ["Libre Franklin", "Libre Franklin"],
    ["Mona Sans", "Source Serif 4"],
    ["Archivo", "Work Sans"],
  ],
  colours: [
    ["#005136", "#297257"],
    ["#005366", "#127285"],
    ["#784e00", "#9b7233"],
    ["#973023", "#b24e40"],
    ["#15632f", "#3c7f4d"],
    ["#00437f", "#2766a1"],
  ],
  size: 13.8,
  css: `line-height: 1.42; --l-pad: 52px; --l-rail: 196px; --l-railgap: 22px; --l-sec: 16px; --l-ent: 11px;
  .r-name { font-size: calc(52px * var(--l-nm)); font-weight: 800; letter-spacing: -0.04em; }
  .r-section { padding-block-start: 14px; border-block-start: 4px solid var(--l-ink); }
  .r-heading { font-size: 19px; gap: 8px; hyphens: manual; overflow-wrap: break-word; }`,
});
