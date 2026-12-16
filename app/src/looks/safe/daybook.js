import { defineLook } from "../record";

export default defineLook({
  id: "daybook",
  name: "Daybook",
  tier: "safe",
  fits: ["care","next-job","first-job"],
  summary: "A compact head and a left column for skills and education, in a clear plain sans.",
  head: "compact",
  body: "side-start",
  section: "rule-above",
  entry: "stack",
  tags: "run",
  bullet: "dot",
  pairs: [
    ["Atkinson Hyperlegible","Atkinson Hyperlegible"],
    ["IBM Plex Sans","IBM Plex Serif"],
    ["Work Sans","Work Sans"],
  ],
  colours: [
    ["#005459","#1d7074"],
    ["#005d8b","#04729e"],
    ["#934319","#aa5c37"],
    ["#7f1e30","#9d404c"],
    ["#365b1e","#53783e"],
    ["#444e5e","#5f6a7a"],
  ],
  size: 13.8,
  css: `--l-pad: 54px;
  --l-side: 178px;
  .r-heading { font-size: 14.5px; }`,
});
