import { defineLook } from "../record";

export default defineLook({
  id: "lattice",
  name: "Lattice",
  tier: "middle",
  fits: ["formal","academic"],
  summary: "A newspaper nameplate over boxed sections, with jobs listed plainly inside.",
  head: "rules",
  body: "one",
  section: "box",
  entry: "stack",
  tags: "run",
  bullet: "square",
  pairs: [
    ["Source Serif 4", "Source Serif 4"],
    ["Newsreader", "Libre Franklin"],
    ["Literata", "Newsreader"],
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
  spacing: "compact",
  css: `--l-sec: 4px; --l-hd: 2px; line-height: 1.26; --l-pad: 40px; --l-ent: 4px; --l-bul: 1px; .r-heading { font-size: 15px; }`,
});
