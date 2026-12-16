import { defineLook } from "../record";

export default defineLook({
  id: "harbour",
  name: "Harbour",
  tier: "safe",
  fits: ["formal","next-job","academic"],
  summary: "A short bar under the name, section names in a rail and jobs hung from a line.",
  head: "underbar",
  body: "rail",
  section: "rule-above",
  entry: "indent",
  tags: "run",
  bullet: "dash",
  pairs: [
    ["Literata","IBM Plex Sans"],
    ["Mona Sans","Mona Sans"],
    ["EB Garamond","Source Serif 4"],
  ],
  colours: [
    ["#00437f","#2766a1"],
    ["#7f1e30","#9d404c"],
    ["#08633d","#307954"],
    ["#2c2e33","#53555b"],
    ["#784e00","#9b7233"],
    ["#6a3975","#83548e"],
  ],
  size: 13.8,
  css: `--l-pad: 60px;
  --l-rail: 130px;
  .r-heading { font-size: 14.5px; }`,
});
