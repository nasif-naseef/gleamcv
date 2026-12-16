import { defineLook } from "../record";

export default defineLook({
  id: "daybook",
  name: "Daybook",
  tier: "safe",
  fits: ["next-job", "long-career", "care"],
  summary: "Dates run down their own bold column and every entry is ruled off, like the lines of a ledger.",
  head: "compact",
  body: "one",
  section: "plain",
  entry: "dates-start",
  tags: "run",
  bullet: "dash",
  pairs: [
    ["IBM Plex Sans", "IBM Plex Serif"],
    ["Literata", "Literata"],
    ["Work Sans", "Work Sans"],
  ],
  colours: [
    ["#8a3b12", "#a9552a"],
    ["#1f4e79", "#3d78ad"],
    ["#23603a", "#3f8359"],
    ["#7f1e30", "#a04353"],
    ["#444e5e", "#5f6a7a"],
    ["#6a3975", "#83548e"],
  ],
  size: 13.8,
  css: `--l-pad: 50px;
  --l-sec: 12px; --l-ent: 0px; --l-date: 112px; line-height: 1.4;
  .r-name { font-size: calc(36px * var(--l-nm)); font-weight: 700; }
  .r-role { font-size: 16px; }
  .r-body { margin-block-start: 14px; }
  .r-summary { margin-block-start: 12px; }
  .r-items > article { padding-block: 5px; border-block-start: 1px solid var(--l-hair); }
  .r-items > article:first-child { border-block-start: 2px solid var(--l-ink); }
  .r-heading { font-size: 18px; }
  .r-dates { font-weight: 700; }`,
});
