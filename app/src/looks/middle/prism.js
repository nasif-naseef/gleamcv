import { defineLook } from "../record";

export default defineLook({
  id: "prism",
  name: "Prism",
  tier: "middle",
  fits: ["tech", "creative"],
  summary: "A tall bar beside a heavy name, solid section tabs, and a dotted line joining each job.",
  head: "bar",
  body: "one",
  section: "tab",
  entry: "route",
  tags: "dots",
  bullet: "diamond",
  pairs: [
    ["Archivo", "Instrument Sans"],
    ["Mona Sans", "Literata"],
    ["Space Grotesk", "Work Sans"],
  ],
  colours: [
    ["#365b1e", "#53783e"],
    ["#9e2d52", "#b94d6c"],
    ["#7e4b00", "#a16e2b"],
    ["#662162", "#894684"],
    ["#343843", "#595d69"],
    ["#393f9d", "#535eb9"],
  ],
  size: 13.8,
  css: `line-height: 1.4; --l-pad: 52px; --l-sec: 12px; --l-ent: 8px;
  .r-name { font-size: calc(48px * var(--l-nm)); font-weight: 800; letter-spacing: -0.045em; }
  .r-role { font-size: 20px; }
  .r-heading { font-size: 15px; }`,
});
