import { defineLook } from "../record";

export default defineLook({
  id: "mosaic",
  name: "Mosaic",
  tier: "middle",
  fits: ["creative", "first-job"],
  summary: "Every section is its own pale tile, a narrow column of tiles at the start and wider ones beside it.",
  head: "tint",
  body: "side-start",
  section: "plain",
  entry: "stack",
  tags: "tinted",
  bullet: "diamond",
  pairs: [
    ["Space Grotesk", "Instrument Sans"],
    ["Mona Sans", "Source Serif 4"],
    ["Archivo", "Atkinson Hyperlegible"],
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
  css: `--l-size: 13.8px; line-height: 1.34; --l-pad: 48px; --l-side: 204px; --l-colgap: 14px; --l-sec: 6px; --l-ent: 10px;
  .r-body { margin-block-start: 14px; align-items: stretch; }
  .r-col { display: flex; flex-direction: column; }
  .r-col > .r-section:last-child { flex: 1; }
  .r-name { font-size: calc(46px * var(--l-nm)); }
  .r-section { background: var(--l-tint); padding: 7px 11px 8px; border-radius: 8px; box-decoration-break: clone; }
  .r-side .r-section { background: var(--l-tint-2); }
  .r-heading { font-size: 14.5px; }
  .r-main { font-size: 1.14em; line-height: 1.42; }`,
});
