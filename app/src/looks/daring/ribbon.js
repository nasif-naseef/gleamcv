import { defineLook } from "../record";

export default defineLook({
  id: "ribbon",
  name: "Ribbon",
  tier: "daring",
  fits: ["creative", "next-job"],
  summary: "Section names are coloured ribbons that reach out into the page margin, with a route line joining the entries.",
  head: "plain",
  body: "one",
  section: "tab",
  entry: "route",
  tags: "dots",
  bullet: "dot",
  pairs: [
    ["Fraunces", "Instrument Sans"],
    ["Mona Sans", "Source Serif 4"],
    ["Barlow Condensed", "Work Sans"],
  ],
  colours: [
    ["#161616", "#e0451f"],
    ["#0f2a3d", "#0d77b5"],
    ["#2b1636", "#a6309b"],
    ["#14301f", "#1d8348"],
    ["#33210a", "#c26a00"],
    ["#1a1d3a", "#4a54d6"],
  ],
  size: 13.7,
  css: `--l-ent: 7px; --l-sec: 12px; --l-bul: 2px; --l-hd: 5px; line-height: 1.36; --l-pad: 60px;
  .r-name { font-size: calc(44px * var(--l-nm)); font-weight: 700; letter-spacing: -0.03em; }
  .r-role { font-size: 18px; color: var(--r-secondary); font-weight: 600; }
  .r-heading { inline-size: fit-content; min-inline-size: 190px; margin-inline-start: -24px; padding: 5px 26px 5px 24px; font-size: 15px; }`,
});
