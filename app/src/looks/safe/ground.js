import { defineLook } from "../record";

export default defineLook({
  id: "ground",
  name: "Ground",
  tier: "safe",
  fits: ["next-job", "care", "first-job"],
  summary: "The page rests on a shaded foot of tinted section names, with thin lines marking each entry.",
  head: "plain",
  body: "one",
  section: "tab",
  entry: "indent",
  tags: "run",
  bullet: "dot",
  pairs: [
    ["Work Sans", "Work Sans"],
    ["Source Serif 4", "Instrument Sans"],
    ["Literata", "Libre Franklin"],
  ],
  colours: [
    ["#34503a", "#5b7d60"],
    ["#1f4e79", "#3d78ad"],
    ["#23603a", "#3f8359"],
    ["#444e5e", "#5f6a7a"],
    ["#6a3975", "#83548e"],
    ["#8a4a10", "#a9641f"],
  ],
  size: 14,
  css: `--l-pad: 52px; --l-sec: 16px; --l-ent: 11px; --l-hd: 6px; line-height: 1.42;
  --l-tint: color-mix(in srgb, var(--r-primary) 8%, #fff);
  .r-name { font-size: calc(44px * var(--l-nm)); font-weight: 700; }
  .r-heading { font-size: 14px; padding: 2px 10px; margin-block-end: 6px; }
  .r-body { margin-block-start: 14px; }`,
});
