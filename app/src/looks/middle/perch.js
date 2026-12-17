import { defineLook } from "../record";

export default defineLook({
  id: "perch",
  name: "Perch",
  tier: "middle",
  fits: ["care","first-job"],
  summary: "A centred head with a narrow side column first, then headings as solid tabs and dates under each job.",
  head: "centred",
  body: "side-start",
  section: "tab",
  entry: "date-under",
  tags: "run",
  bullet: "square",
  pairs: [
    ["Literata", "Literata"],
    ["Fraunces", "Libre Franklin"],
    ["Mona Sans", "Source Serif 4"],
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
  css: `--l-ent: 20px; --l-sec: 30px; --l-side: 232px; --l-pad: 56px;
  .r-main { font-size: 1.22em; line-height: 1.46; }`,
});
