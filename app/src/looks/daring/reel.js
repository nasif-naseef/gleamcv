import { defineLook } from "../record";

export default defineLook({
  id: "reel",
  name: "Reel",
  tier: "daring",
  fits: ["creative", "tech"],
  summary: "Section names set huge in a wide left column, like film credits, with the details beside them.",
  head: "underbar",
  body: "rail",
  section: "big",
  entry: "rule",
  tags: "dots",
  bullet: "square",
  pairs: [
    ["Barlow Condensed", "Instrument Sans"],
    ["Mona Sans", "Work Sans"],
    ["Archivo", "Libre Franklin"],
  ],
  colours: [
    ["#15161b", "#e23a24"],
    ["#0e2740", "#1a6fd0"],
    ["#2b1236", "#b52c9c"],
    ["#0f2d1c", "#12894a"],
    ["#35200a", "#c76a06"],
    ["#1b1c40", "#5148d8"],
  ],
  size: 13.5,
  css: `--l-size: 13.5px;
  --l-sec: 15px;
  --l-ent: 9px;
  --l-hd: 6px;
  line-height: 1.4;
  --l-pad: 56px;
  --l-rail: 214px;
  --l-railgap: 30px;
  .r-name { font-size: calc(64px * var(--l-nm)); font-weight: 800; line-height: 0.94; letter-spacing: -0.02em; }
  .r-section { padding-block-start: 12px; border-block-start: 4px solid var(--r-primary); }
  .r-heading { font-size: 23px; font-weight: 800; line-height: 1; letter-spacing: -0.015em; color: var(--r-primary);  }`,
});
