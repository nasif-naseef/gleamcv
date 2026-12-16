import { defineLook } from "../record";

export default defineLook({
  id: "nook",
  name: "Nook",
  tier: "middle",
  fits: ["next-job", "care"],
  summary: "Name, role and contacts in a narrow column beside a large summary, with a ruled column of facts.",
  head: "name-rail",
  body: "side-start",
  section: "caps",
  entry: "date-under",
  tags: "list",
  bullet: "dot",
  pairs: [
    ["IBM Plex Sans", "IBM Plex Sans"],
    ["Source Serif 4", "Source Serif 4"],
    ["Libre Franklin", "Work Sans"],
  ],
  colours: [
    ["#662162", "#894684"],
    ["#343843", "#595d69"],
    ["#393f9d", "#535eb9"],
    ["#334a62", "#546b84"],
    ["#005d8b", "#04729e"],
    ["#005136", "#297257"],
  ],
  size: 13.8,
  css: `line-height: 1.42; --l-pad: 52px; --l-rail: 200px; --l-side: 200px; --l-colgap: 30px; --l-sec: 18px; --l-ent: 11px;
  .r-name { font-size: calc(36px * var(--l-nm)); }
  .r-summary { font-size: 1.2em; }
  .r-body { border-block-start: 5px solid var(--r-secondary); padding-block-start: 22px; margin-block-start: 22px; }
  .r-side { padding-inline-end: 22px; border-inline-end: 1px solid var(--l-rule); margin-inline-end: -15px; }
  .r-heading { font-size: 13.5px; }
  .r-main { font-size: 1.14em; line-height: 1.46; }`,
});
