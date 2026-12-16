import { defineLook } from "../record";

export default defineLook({
  id: "stencil",
  name: "Stencil",
  tier: "daring",
  fits: ["creative", "first-job"],
  summary: "Blunt condensed type, square outlined entries and a thick bar on every heading; a poster for a person.",
  head: "headline",
  body: "side-start",
  section: "bar",
  entry: "outlined",
  tags: "dots",
  bullet: "square",
  pairs: [
    ["Barlow Condensed", "Archivo"],
    ["Archivo", "Instrument Sans"],
    ["Mona Sans", "Work Sans"],
  ],
  colours: [
    ["#111111", "#e0360c"],
    ["#0b1f3a", "#1b64d9"],
    ["#2a0f2e", "#c21f8a"],
    ["#0e2a1a", "#00844a"],
    ["#2c1d00", "#c46a00"],
    ["#1a1530", "#6d4bd6"],
  ],
  size: 13.7,
  css: `--l-pad: 54px;
  --l-side: 190px;
  --l-sec: 22px;
  .r-name { font-size: calc(88px * var(--l-nm)); font-weight: 800; line-height: 0.86; letter-spacing: -0.01em; }
  .r-role { font-size: 20px; margin-block-start: 8px; }
  .r-contacts { border-block-start-width: 12px; }
  .r-heading { font-size: 20px; border-inline-start-width: 9px; }
  .r-items > article { border: 2px solid var(--l-ink); border-radius: 0; padding: 11px 14px 12px; }
  .r-side .r-items > article { border: 0; padding: 0; }`,
});
