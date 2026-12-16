import { defineLook } from "../record";

export default defineLook({
  id: "grain",
  name: "Grain",
  tier: "safe",
  fits: ["creative","next-job","tech"],
  summary: "Name and role on one line, a quiet side column beside the head and plain section names.",
  head: "lead-line",
  body: "split",
  section: "plain",
  entry: "stack",
  tags: "run",
  bullet: "dot",
  pairs: [
    ["Instrument Serif","Instrument Sans"],
    ["Space Grotesk","Work Sans"],
    ["Newsreader","Libre Franklin"],
  ],
  colours: [
    ["#934319","#aa5c37"],
    ["#2c2e33","#53555b"],
    ["#393f9d","#535eb9"],
    ["#365b1e","#53783e"],
    ["#7f1e30","#9d404c"],
    ["#005459","#1d7074"],
  ],
  size: 13.8,
  css: `--l-pad: 56px;
  --l-side: 182px;
  .r-heading { font-size: 14.5px; }`,
});
