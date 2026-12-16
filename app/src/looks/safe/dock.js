import { defineLook } from "../record";

export default defineLook({
  id: "dock",
  name: "Dock",
  tier: "safe",
  fits: ["tech","next-job","creative"],
  summary: "A bar beside the name, section names in a rail and the date under each job title.",
  head: "bar",
  body: "rail",
  section: "plain",
  entry: "date-under",
  tags: "run",
  bullet: "chevron",
  pairs: [
    ["Mona Sans","Work Sans"],
    ["Space Grotesk","Literata"],
    ["Libre Franklin","IBM Plex Serif"],
  ],
  colours: [
    ["#393f9d","#535eb9"],
    ["#005459","#1d7074"],
    ["#784e00","#9b7233"],
    ["#2c2e33","#53555b"],
    ["#982f49","#b04b60"],
    ["#365b1e","#53783e"],
  ],
  size: 13.8,
  css: `--l-pad: 58px;
  --l-rail: 132px;
  .r-heading { font-size: 14.5px; }
  .r-ident { border-inline-start-width: 22px; padding-inline-start: 22px; }
  .r-name { font-size: calc(50px * var(--l-nm)); }`,
});
