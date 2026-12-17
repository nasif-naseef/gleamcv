import { defineLook } from "../record";

export default defineLook({
  id: "kite",
  name: "Kite",
  tier: "middle",
  fits: ["first-job", "creative"],
  summary: "A tall condensed name over a thick coloured rule, with a narrow column of facts at the end.",
  head: "headline",
  body: "side-end",
  section: "rule-under",
  entry: "stack",
  tags: "list",
  bullet: "square",
  pairs: [
    ["Barlow Condensed", "Work Sans"],
    ["Archivo", "Libre Franklin"],
    ["Mona Sans", "Source Serif 4"],
  ],
  colours: [
    ["#343843", "#595d69"],
    ["#393f9d", "#535eb9"],
    ["#334a62", "#546b84"],
    ["#005d8b", "#04729e"],
    ["#005136", "#297257"],
    ["#005366", "#127285"],
  ],
  size: 13.8,
  css: `line-height: 1.4; --l-pad: 52px; --l-side: 244px; --l-sec: 18px; --l-ent: 18px;
  .r-name { font-size: calc(64px * var(--l-nm)); font-weight: 700; text-transform: none; }
  .r-role { font-size: 22px; }
  .r-contacts { border-block-start-width: 10px; }
  .r-heading { font-size: 18px; }
  .r-main { font-size: 1.15em; line-height: 1.46; }
  .r-main .r-entry li { margin-block-start: 6px; }`,
});
