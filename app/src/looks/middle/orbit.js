import { defineLook } from "../record";

export default defineLook({
  id: "orbit",
  name: "Orbit",
  tier: "middle",
  fits: ["creative", "first-job"],
  summary: "A large round portrait and name, jobs beside a tinted strip of facts that runs down the page.",
  head: "photo-start",
  body: "tint",
  section: "caps",
  entry: "stack",
  tags: "list",
  bullet: "dot",
  pairs: [
    ["Instrument Serif", "Instrument Sans"],
    ["Newsreader", "Work Sans"],
    ["Fraunces", "Source Serif 4"],
  ],
  colours: [
    ["#831826", "#a84348"],
    ["#0050a2", "#2569b8"],
    ["#365b1e", "#53783e"],
    ["#9e2d52", "#b94d6c"],
    ["#7e4b00", "#a16e2b"],
    ["#662162", "#894684"],
  ],
  size: 13.8,
  css: `--l-size: 13.8px; --l-pad: 50px; --l-side: 228px; --l-colgap: 46px; --l-sec: 31px; --l-ent: 20px; line-height: 1.34;
  .r-photo { width: 104px; height: 104px; }
  .r-name { font-size: calc(54px * var(--l-nm)); font-weight: 400; }
  .r-role { font-size: 19px; }
  .r-side { padding-inline: 4px 0; }
  .r-heading { font-size: 13px; }
  .r-side .r-col { gap: 16px; }
  .r-main { font-size: 1.2em; line-height: 1.44; }`,
});
