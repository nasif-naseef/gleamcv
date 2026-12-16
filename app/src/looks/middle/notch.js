import { defineLook } from "../record";

export default defineLook({
  id: "notch",
  name: "Notch",
  tier: "middle",
  fits: ["next-job", "tech"],
  summary: "A thick coloured edge over the name, with the role at the far end, and entries set beside narrow titles.",
  head: "lead-line",
  body: "one",
  section: "bar",
  entry: "narrow-left",
  tags: "columns",
  bullet: "chevron",
  pairs: [
    ["Fraunces", "Source Serif 4"],
    ["Newsreader", "Libre Franklin"],
    ["EB Garamond", "Instrument Sans"],
  ],
  colours: [
    ["#7e4b00", "#a16e2b"],
    ["#662162", "#894684"],
    ["#343843", "#595d69"],
    ["#393f9d", "#535eb9"],
    ["#334a62", "#546b84"],
    ["#005d8b", "#04729e"],
  ],
  size: 13.8,
  css: `line-height: 1.4; --l-pad: 54px; --l-sec: 16px; --l-ent: 11px;
  .r-header { border-block-start: 12px solid var(--r-primary); padding-block-start: 12px; }
  .r-name { font-size: calc(50px * var(--l-nm)); font-weight: 600; }
  .r-role { font-size: 18px; }
  .r-heading { font-size: 17px; }`,
});
