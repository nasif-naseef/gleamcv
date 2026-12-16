import { defineLook } from "../record";

export default defineLook({
  id: "log",
  name: "Log",
  tier: "middle",
  fits: ["formal","long-career"],
  summary: "A small name, heavy rules between sections, and one line for each job: dates, title and employer.",
  head: "compact",
  body: "one",
  section: "rule-above",
  entry: "compact-row",
  tags: "ruled",
  bullet: "dash",
  pairs: [
    ["IBM Plex Sans", "IBM Plex Sans"],
    ["Source Serif 4", "Source Serif 4"],
    ["Libre Franklin", "Work Sans"],
  ],
  colours: [
    ["#0050a2", "#2569b8"],
    ["#365b1e", "#53783e"],
    ["#9e2d52", "#b94d6c"],
    ["#7e4b00", "#a16e2b"],
    ["#662162", "#894684"],
    ["#343843", "#595d69"],
  ],
  size: 13.7,
  css: `--l-pad: 44px;
  --l-ent: 3px;
  line-height: 1.26; --l-bul: 1px; --l-hd: 6px;
  --l-sec: 9px;
  --l-date: 150px;
  .r-section { border-block-start: 3px solid var(--r-primary); padding-block-start: 8px; }
  .r-heading { font-size: 15px; }`,
});
