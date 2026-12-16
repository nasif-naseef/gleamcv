import { defineLook } from "../record";

export default defineLook({
  id: "folio",
  name: "Folio",
  tier: "safe",
  fits: ["formal","academic","long-career"],
  summary: "A centred head, small capital section names and entries divided by hairlines.",
  head: "centred",
  body: "one",
  section: "caps",
  entry: "rule",
  tags: "columns",
  bullet: "dash",
  pairs: [
    ["EB Garamond","EB Garamond"],
    ["Libre Franklin","Source Serif 4"],
    ["Newsreader","IBM Plex Sans"],
  ],
  colours: [
    ["#7f1e30","#9d404c"],
    ["#183356","#2e496b"],
    ["#1d4e2b","#3c6a46"],
    ["#2c2e33","#53555b"],
    ["#393f9d","#535eb9"],
    ["#784e00","#9b7233"],
  ],
  size: 13.8,
  css: `--l-pad: 62px;
  .r-name { font-weight: 500; }
  .r-heading { font-size: 12.8px; }`,
});
