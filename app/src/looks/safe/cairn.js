import { defineLook } from "../record";

export default defineLook({
  id: "cairn",
  name: "Cairn",
  tier: "safe",
  fits: ["long-career","next-job","tech"],
  summary: "A small compact head with plain section names, so the dates column does the work.",
  head: "lead-line",
  body: "one",
  section: "plain",
  entry: "dates-start",
  tags: "run",
  bullet: "dash",
  pairs: [
    ["Barlow Condensed","Source Serif 4"],
    ["Newsreader","Work Sans"],
    ["Literata","Libre Franklin"],
  ],
  colours: [
    ["#2c2e33","#53555b"],
    ["#005459","#1d7074"],
    ["#934319","#aa5c37"],
    ["#183356","#2e496b"],
    ["#542a57","#704672"],
    ["#1d4e2b","#3c6a46"],
  ],
  size: 13.8,
  css: `--l-sec: 20px; --l-ent: 11px; --l-hd: 8px; --l-bul: 2px;
  --l-pad: 52px;
  --l-date: 118px;
  .r-heading { font-size: 15px; }
  .r-name { font-size: calc(36px * var(--l-nm)); }
  .r-dates { font-size: 0.92em; }`,
});
