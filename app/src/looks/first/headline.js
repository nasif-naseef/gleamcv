import { defineLook } from "../record";

export default defineLook({
  id: "headline",
  name: "Headline",
  tier: "daring",
  fits: ["creative", "tech"],
  summary: "The name set huge and condensed, everything else small and exact; for people whose name is the brand.",
  head: "headline",
  body: "rail",
  section: "rule-above",
  entry: "stack",
  tags: "columns",
  bullet: "square",
  pairs: [
    ["Barlow Condensed", "Instrument Sans"],
    ["Fraunces", "Work Sans"],
    ["Mona Sans", "IBM Plex Sans"],
  ],
  colours: [
    ["#281916", "#d33e25"],
    ["#161d29", "#1e59cd"],
    ["#26181f", "#b22578"],
    ["#122119", "#00804c"],
    ["#261a11", "#cb6800"],
    ["#1e1a27", "#7145b5"],
  ],
  size: 13.4,
  css: `--l-pad: 60px;
  --l-rail: 168px;
  .r-heading { color: var(--l-ink); font-size: 17px; font-weight: 700; }
  .r-section { border-block-start-color: var(--l-ink); }
  .r-role { color: var(--l-ink); }`,
});
