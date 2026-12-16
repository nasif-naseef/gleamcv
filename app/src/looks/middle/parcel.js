import { defineLook } from "../record";

export default defineLook({
  id: "parcel",
  name: "Parcel",
  tier: "middle",
  fits: ["creative","next-job"],
  summary: "A bold name bar over a tinted column of skills, with ruled headings above the work.",
  head: "bar",
  body: "tint",
  section: "rule-above",
  entry: "stack",
  tags: "run",
  bullet: "diamond",
  pairs: [
    ["Fraunces", "Work Sans"],
    ["Mona Sans", "Mona Sans"],
    ["Instrument Serif", "Libre Franklin"],
  ],
  colours: [
    ["#334a62", "#546b84"],
    ["#005d8b", "#04729e"],
    ["#005136", "#297257"],
    ["#005366", "#127285"],
    ["#784e00", "#9b7233"],
    ["#973023", "#b24e40"],
  ],
  size: 13.7,
  css: `--l-pad: 56px;`,
});
