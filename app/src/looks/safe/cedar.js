import { defineLook } from "../record";

export default defineLook({
  id: "cedar",
  name: "Cedar",
  tier: "safe",
  fits: ["next-job","tech","first-job"],
  summary: "A bar beside the name, a narrow column of skills first and hairlines between jobs.",
  head: "bar",
  body: "side-start",
  section: "plain",
  entry: "rule",
  tags: "run",
  bullet: "chevron",
  pairs: [
    ["Work Sans","Work Sans"],
    ["Space Grotesk","Instrument Sans"],
    ["Mona Sans","IBM Plex Serif"],
  ],
  colours: [
    ["#08633d","#307954"],
    ["#00437f","#2766a1"],
    ["#934319","#aa5c37"],
    ["#6a3975","#83548e"],
    ["#444e5e","#5f6a7a"],
    ["#982f49","#b04b60"],
  ],
  size: 14.4,
  css: `--l-pad: 52px; --l-sec: 26px; --l-ent: 12px; --l-bul: 3px; line-height: 1.5;
  --l-side: 216px;
  .r-name { font-size: calc(46px * var(--l-nm)); }
  .r-heading { font-size: 14.5px; }
  .r-side { background: var(--l-tint-2); padding: 18px 16px; }
  .r-main { font-size: 1.16em; }`,
});
