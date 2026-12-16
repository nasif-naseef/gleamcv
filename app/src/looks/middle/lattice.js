import { defineLook } from "../record";

export default defineLook({
  id: "lattice",
  name: "Lattice",
  tier: "middle",
  fits: ["formal","academic"],
  summary: "A newspaper nameplate over boxed sections, each job in a thin outline of its own.",
  head: "rules",
  body: "one",
  section: "box",
  entry: "outlined",
  tags: "outline",
  bullet: "square",
  pairs: [
    ["Source Serif 4", "Source Serif 4"],
    ["Newsreader", "Libre Franklin"],
    ["Literata", "Literata"],
  ],
  colours: [
    ["#365b1e", "#53783e"],
    ["#9e2d52", "#b94d6c"],
    ["#7e4b00", "#a16e2b"],
    ["#662162", "#894684"],
    ["#343843", "#595d69"],
    ["#393f9d", "#535eb9"],
  ],
  size: 13.7,
  css: `--l-pad: 58px;
  --l-sec: 20px;
  --l-ent: 10px;
  .r-heading { font-size: 15px; }`,
});
