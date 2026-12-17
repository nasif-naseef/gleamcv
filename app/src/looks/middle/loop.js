import { defineLook } from "../record";

export default defineLook({
  id: "loop",
  name: "Loop",
  tier: "middle",
  fits: ["next-job", "creative"],
  summary: "A big light name over a short thick bar, a plain column of facts, and a line down each job.",
  head: "underbar",
  body: "split",
  section: "lined",
  entry: "indent",
  tags: "list",
  bullet: "dash",
  pairs: [
    ["Fraunces", "Source Serif 4"],
    ["Newsreader", "Instrument Sans"],
    ["Instrument Serif", "Libre Franklin"],
  ],
  colours: [
    ["#973023", "#b24e40"],
    ["#15632f", "#3c7f4d"],
    ["#00437f", "#2766a1"],
    ["#831826", "#a84348"],
    ["#0050a2", "#2569b8"],
    ["#365b1e", "#53783e"],
  ],
  size: 14.8,
  css: `--l-size: 14.8px; line-height: 1.62; --l-pad: 56px; --l-side: 200px; --l-sec: 40px; --l-ent: 28px;
  .r-name { font-size: calc(66px * var(--l-nm)); font-weight: 400; letter-spacing: -0.04em; }
  .r-role { font-size: 19px; }
  .r-heading { font-size: 16px; }`,
});
