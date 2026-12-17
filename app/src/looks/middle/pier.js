import { defineLook } from "../record";

export default defineLook({
  id: "pier",
  name: "Pier",
  tier: "middle",
  fits: ["first-job", "care"],
  summary: "A nameplate between two rules, then facts in a narrow column at the end with heavy rules over each part.",
  head: "rules",
  body: "side-end",
  section: "run-in",
  entry: "rule",
  tags: "list",
  bullet: "dot",
  pairs: [
    ["EB Garamond", "Source Serif 4"],
    ["Newsreader", "Instrument Sans"],
    ["Fraunces", "Libre Franklin"],
  ],
  colours: [
    ["#9e2d52", "#b94d6c"],
    ["#7e4b00", "#a16e2b"],
    ["#662162", "#894684"],
    ["#343843", "#595d69"],
    ["#393f9d", "#535eb9"],
    ["#334a62", "#546b84"],
  ],
  size: 13.8,
  css: `--l-side: 232px; --l-sec: 25px; line-height: 1.27; --l-pad: 44px; --l-ent: 17px; --l-size: 13.8px; .r-name { font-size: calc(54px * var(--l-nm)); }
  .r-side { background: var(--l-tint); padding: 4px 16px 16px; }
  .r-side .r-section { padding-block-start: 10px; border-block-start: 5px solid var(--r-secondary); }
  .r-main { font-size: 1.2em; line-height: 1.4; }`,
});
