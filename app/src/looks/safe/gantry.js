import { defineLook } from "../record";

export default defineLook({
  id: "gantry",
  name: "Gantry",
  tier: "safe",
  fits: ["care","first-job","formal"],
  summary: "Small capital section names, and a left column for skills and education.",
  head: "plain",
  body: "side-start",
  section: "caps",
  entry: "stack",
  tags: "run",
  bullet: "dot",
  pairs: [
    ["Source Serif 4","Atkinson Hyperlegible"],
    ["IBM Plex Sans","IBM Plex Sans"],
    ["Archivo","Newsreader"],
  ],
  colours: [
    ["#005459","#1d7074"],
    ["#183356","#2e496b"],
    ["#365b1e","#53783e"],
    ["#982f49","#b04b60"],
    ["#6a3975","#83548e"],
    ["#784e00","#9b7233"],
  ],
  size: 13.8,
  css: `--l-pad: 56px;
  --l-side: 178px;
  .r-name { font-size: calc(40px * var(--l-nm)); }
  .r-heading { font-size: 12.8px; }`,
});
