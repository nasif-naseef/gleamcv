import { defineLook } from "../record";

export default defineLook({
  id: "binder",
  name: "Binder",
  tier: "safe",
  fits: ["formal","care","next-job"],
  summary: "Dark underlined headings and a ruled side column for skills and education.",
  head: "plain",
  body: "side-end",
  section: "rule-under",
  entry: "stack",
  tags: "run",
  bullet: "square",
  pairs: [
    ["Libre Franklin","Libre Franklin"],
    ["Source Serif 4","IBM Plex Sans"],
    ["Fraunces","Literata"],
  ],
  colours: [
    ["#183356","#2e496b"],
    ["#08633d","#307954"],
    ["#7f1e30","#9d404c"],
    ["#2c2e33","#53555b"],
    ["#005459","#1d7074"],
    ["#542a57","#704672"],
  ],
  size: 13.8,
  css: `--l-pad: 56px;
  --l-side: 190px;
  .r-name { font-size: calc(42px * var(--l-nm)); }`,
});
