import { defineLook } from "../record";

export default defineLook({
  id: "sprint",
  name: "Sprint",
  tier: "daring",
  fits: ["tech", "next-job"],
  summary: "Large condensed dates lead every job, and the name is small and tight; made for fast, recent careers.",
  head: "aligned",
  body: "one",
  section: "big",
  entry: "dates-start",
  tags: "dots",
  bullet: "square",
  pairs: [
    ["Barlow Condensed", "Instrument Sans"],
    ["Archivo", "Work Sans"],
    ["Mona Sans", "Libre Franklin"],
  ],
  colours: [
    ["#12181f", "#e0421b"],
    ["#0d2a45", "#1c6fcf"],
    ["#2c1a36", "#b02fa0"],
    ["#12301f", "#16874a"],
    ["#34220c", "#c46b08"],
    ["#1b1b3c", "#5248d6"],
  ],
  size: 13.5,
  css: `--l-size: 13.5px;
  --l-sec: 12px;
  --l-ent: 7px;
  --l-hd: 6px;
  line-height: 1.4;
  --l-pad: 54px;
  --l-date: 188px;
  --l-gut: calc(var(--l-date) + 26px);
  .r-name { font-size: calc(56px * var(--l-nm)); font-weight: 800; letter-spacing: -0.04em; }
  .r-heading { font-size: 22px; font-weight: 800; }
  .r-dates { font-family: var(--r-head); word-spacing: var(--l-wsh, 0em); font-size: 19px; font-weight: 800; line-height: 1.1; color: var(--r-secondary); }
  .r-item-title { font-size: 1.08em; }`,
});
