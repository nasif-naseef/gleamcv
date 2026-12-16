import { defineLook } from "../record";

export default defineLook({
  id: "log",
  name: "Log",
  tier: "middle",
  fits: ["formal","long-career"],
  summary: "A small name and one line for each job, dates, title and employer side by side.",
  head: "compact",
  body: "one",
  section: "caps",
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
  css: `--l-pad: 50px;
  line-height: 1.33;
  --l-sec: 15px;
  --l-ent: 8px;
  --l-date: 150px;
  .r-heading { font-size: 13px; letter-spacing: 0.06em; }`,
});
