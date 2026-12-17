import { defineLook } from "../record";

export default defineLook({
  id: "panel",
  name: "Panel",
  tier: "middle",
  fits: ["next-job", "formal"],
  summary: "A heavy name over a framed page, with jobs in a narrow column beside their story.",
  head: "underbar",
  body: "one",
  section: "lined",
  entry: "narrow-left",
  tags: "run",
  bullet: "chevron",
  pairs: [
    ["Libre Franklin", "Libre Franklin"],
    ["Fraunces", "Instrument Sans"],
    ["Archivo", "Source Serif 4"],
  ],
  colours: [
    ["#0050a2", "#2569b8"],
    ["#365b1e", "#53783e"],
    ["#9e2d52", "#b94d6c"],
    ["#7e4b00", "#a16e2b"],
    ["#662162", "#894684"],
    ["#343843", "#595d69"],
  ],
  size: 13.8,
  css: `--l-size: 13.8px; --l-pad: 50px; --l-sec: 10px; --l-ent: 7px; line-height: 1.34;
  .r-name { font-size: calc(48px * var(--l-nm)); font-weight: 800; letter-spacing: -0.04em; }
  .r-body { border: 3px solid var(--r-primary); padding: 12px 22px 14px; }
  .r-heading { font-size: 16px; }`,
});
