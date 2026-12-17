import { defineLook } from "../record";

export default defineLook({
  id: "meadow",
  name: "Meadow",
  tier: "middle",
  fits: ["care", "formal"],
  summary: "A very large light name, centred, over a double rule; entries in a narrow column beside their story.",
  head: "centred",
  body: "one",
  section: "run-in",
  entry: "narrow-left",
  tags: "columns",
  bullet: "dot",
  pairs: [
    ["Instrument Serif", "Instrument Sans"],
    ["Fraunces", "Source Serif 4"],
    ["Newsreader", "Work Sans"],
  ],
  colours: [
    ["#005d8b", "#04729e"],
    ["#005136", "#297257"],
    ["#005366", "#127285"],
    ["#784e00", "#9b7233"],
    ["#973023", "#b24e40"],
    ["#15632f", "#3c7f4d"],
  ],
  size: 13.8,
  css: `line-height: 1.4; --l-pad: 58px; --l-sec: 14px; --l-ent: 9px; 
  .r-name { font-size: calc(52px * var(--l-nm)); font-weight: 400; color: var(--r-primary); letter-spacing: -0.03em; }
  .r-role { font-size: 18px; letter-spacing: 0.01em; }
  .r-contacts { padding-block: 12px; margin-block-start: 12px; border-block: 1px solid var(--l-ink); border-block-end: 4px double var(--l-ink); }
  .r-heading { font-size: 18px; }`,
});
