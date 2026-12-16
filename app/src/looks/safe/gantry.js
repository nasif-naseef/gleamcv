import { defineLook } from "../record";

export default defineLook({
  id: "gantry",
  name: "Gantry",
  tier: "safe",
  fits: ["care","first-job","formal"],
  summary: "Small capital section names, and a left column for skills and education.",
  head: "compact",
  body: "side-end",
  section: "caps",
  entry: "stack",
  tags: "run",
  bullet: "dot",
  pairs: [
    ["IBM Plex Sans","IBM Plex Sans"],
    ["Archivo","Newsreader"],
    ["Source Serif 4","Atkinson Hyperlegible"],
  ],
  colours: [
    ["#005459","#1d7074"],
    ["#183356","#2e496b"],
    ["#365b1e","#53783e"],
    ["#982f49","#b04b60"],
    ["#6a3975","#83548e"],
    ["#784e00","#9b7233"],
  ],
  size: 15,
  css: `--l-pad: 52px; --l-sec: 50px; --l-ent: 42px; --l-bul: 6px; line-height: 1.66;
  --l-side: 242px;
  .r-name { font-size: calc(46px * var(--l-nm)); }
  .r-heading { font-size: 12.8px; }
  .r-main { font-size: 1.1em; }`,
});
