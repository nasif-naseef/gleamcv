import { defineLook } from "../record";

export default defineLook({
  id: "beacon",
  name: "Beacon",
  tier: "safe",
  fits: ["tech","next-job","long-career"],
  summary: "Head on the text column, run-in section names and one-line jobs with dates at the right.",
  head: "aligned",
  body: "one",
  section: "run-in",
  entry: "compact-row",
  tags: "run",
  bullet: "dot",
  pairs: [
    ["IBM Plex Sans","Atkinson Hyperlegible"],
    ["Space Grotesk","IBM Plex Serif"],
    ["Mona Sans","Source Serif 4"],
  ],
  colours: [
    ["#005d8b","#04729e"],
    ["#365b1e","#53783e"],
    ["#6a3975","#83548e"],
    ["#444e5e","#5f6a7a"],
    ["#7f1e30","#9d404c"],
    ["#08633d","#307954"],
  ],
  size: 13.8,
  spacing: "compact",
  css: `--l-pad: 56px;
  .r-heading { font-size: 15px; }`,
});
