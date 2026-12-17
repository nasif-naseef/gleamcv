import { defineLook } from "../record";

export default defineLook({
  id: "plate",
  name: "Plate",
  tier: "middle",
  fits: ["next-job","formal"],
  summary: "A centred name between two rules, headings framed by hairlines and indented entries.",
  head: "centred",
  body: "one",
  section: "lined",
  entry: "indent",
  tags: "columns",
  bullet: "chevron",
  pairs: [
    ["IBM Plex Serif", "IBM Plex Sans"],
    ["Space Grotesk", "Work Sans"],
    ["Newsreader", "Archivo"],
  ],
  colours: [
    ["#343843", "#595d69"],
    ["#393f9d", "#535eb9"],
    ["#334a62", "#546b84"],
    ["#005d8b", "#04729e"],
    ["#005136", "#297257"],
    ["#005366", "#127285"],
  ],
  size: 13.8,
  css: `--l-pad: 54px; --l-sec: 14px; --l-ent: 7px; line-height: 1.4;
  .r-name { font-size: calc(44px * var(--l-nm)); font-weight: 500; letter-spacing: -0.02em; }
  .r-role { font-size: 17px; }
  .r-contacts { margin-block-start: 12px; padding-block: 10px; border-block: 1px solid var(--l-ink); }
  .r-body { margin-block-start: 20px; }
  .r-heading { font-size: 15px; text-transform: none; }`,
});
