import { defineLook } from "../record";

export default defineLook({
  id: "log",
  name: "Log",
  tier: "middle",
  fits: ["formal","long-career"],
  summary: "Name and summary at the left, contacts at the right, solid section tabs and one line for each job.",
  head: "split",
  body: "one",
  section: "tab",
  entry: "compact-row",
  tags: "columns",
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
  size: 14.4,
  css: `--l-pad: 50px; --l-ent: 7px; line-height: 1.4; --l-sec: 16px; --l-date: 138px;
  .r-zoom { grid-template-columns: minmax(0, 1fr) 232px; column-gap: 24px; }
  .r-name { font-size: calc(42px * var(--l-nm)); font-weight: 700; letter-spacing: -0.03em; }`,
});
