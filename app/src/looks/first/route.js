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
  size: 13.7,
  css: `--l-pad: 46px;
  --l-gut: 134px;
  --l-sec: 15px;
  --l-ent: 9px;
  --l-hd: 5px;
  --l-date: 102px;
  --l-track: 30px;
  line-height: 1.4;
  .r-name { font-size: calc(46px * var(--l-nm)); font-weight: 600; }
  .r-contacts { gap: 2px 14px; font-size: 0.94em; margin-block-start: 10px; }
  .r-summary { margin-block-start: 10px; }
  .r-body { margin-block-start: 14px; }
  .r-heading { font-size: 17px; }
  .r-section > .r-content { padding-inline-start: var(--l-gut); }
  .r-section > .r-heading { padding-inline-start: var(--l-gut); }
  .r-items { margin-inline-start: calc(-1 * var(--l-gut)); gap: calc(var(--l-ent) + 4px); }
  .r-items > article::before { margin-block-end: calc(-1 * (var(--l-ent) + 4px)); }
  .r-items > article:last-child::before { margin-block-end: 0; }
  .r-zoom::before { content: ""; display: block; block-size: 7px; margin-inline: calc(-1 * var(--r-pad-x) / var(--r-zoom, 1)); margin-block-end: 20px; background: var(--r-secondary); }`,
});
