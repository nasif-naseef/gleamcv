import { defineLook } from "../record";

export default defineLook({
  id: "route",
  name: "Route",
  tier: "middle",
  fits: ["long-career", "next-job", "tech"],
  summary: "Dates down the left and a line joining each job, so a career reads as a journey.",
  head: "aligned",
  body: "one",
  section: "plain",
  entry: "route",
  tags: "dots",
  bullet: "dot",
  pairs: [
    ["IBM Plex Sans", "IBM Plex Sans"],
    ["Space Grotesk", "Instrument Sans"],
    ["Atkinson Hyperlegible", "Atkinson Hyperlegible"],
  ],
  colours: [
    ["#005d59", "#007a75"],
    ["#784e00", "#9b7233"],
    ["#393f9d", "#535eb9"],
    ["#365b1e", "#53783e"],
    ["#973023", "#b24e40"],
    ["#334a62", "#546b84"],
  ],
  size: 13.4,
  css: `--l-pad: 60px;
  --l-gut: 172px;
  .r-heading { font-size: 17px; }
  .r-section > .r-content { padding-inline-start: var(--l-gut); }
  .r-section > .r-heading { padding-inline-start: var(--l-gut); }
  .r-items { margin-inline-start: calc(-1 * var(--l-gut)); }`,
});
