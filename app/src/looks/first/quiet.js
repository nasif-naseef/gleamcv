import { defineLook } from "../record";

export default defineLook({
  id: "quiet",
  name: "Quiet",
  tier: "safe",
  fits: ["next-job", "care", "formal"],
  summary: "A calm page with section names in a left rail and hairlines between sections.",
  head: "plain",
  body: "rail",
  section: "rule-above",
  entry: "stack",
  tags: "run",
  bullet: "dash",
  pairs: [
    ["Mona Sans", "Mona Sans"],
    ["Source Serif 4", "IBM Plex Sans"],
    ["Instrument Serif", "Source Serif 4"],
  ],
  colours: [
    ["#005d8b", "#04729e"],
    ["#08633d", "#307954"],
    ["#934319", "#aa5c37"],
    ["#982f49", "#b04b60"],
    ["#444e5e", "#5f6a7a"],
    ["#6a3975", "#83548e"],
  ],
  size: 13.6,
  css: `--l-pad: 66px;`,
});
