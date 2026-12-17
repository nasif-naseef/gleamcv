import { defineLook } from "../record";

export default defineLook({
  id: "dossier",
  name: "Dossier",
  tier: "safe",
  fits: ["formal","creative","academic"],
  summary: "A nameplate between rules, section names in a rail, and jobs hung from a line.",
  head: "rules",
  body: "rail",
  section: "plain",
  entry: "indent",
  tags: "dots",
  bullet: "square",
  pairs: [
    ["Source Serif 4","IBM Plex Sans"],
    ["Libre Franklin","Libre Franklin"],
    ["Fraunces","Newsreader"],
  ],
  colours: [
    ["#934319","#aa5c37"],
    ["#183356","#2e496b"],
    ["#08633d","#307954"],
    ["#982f49","#b04b60"],
    ["#444e5e","#5f6a7a"],
    ["#6a3975","#83548e"],
  ],
  size: 13.8,
  css: `--l-pad: 60px;
  --l-rail: 126px;
  .r-name { font-size: calc(40px * var(--l-nm)); }
  .r-heading { font-size: 14.5px; }
  .r-items > article { border-inline-start-width: 4px; }
  header { background: var(--l-tint); margin-inline: calc(-1 * var(--r-pad-x) / var(--r-zoom, 1)); padding-inline: calc(var(--r-pad-x) / var(--r-zoom, 1)); padding-block: 14px; }`,
});
