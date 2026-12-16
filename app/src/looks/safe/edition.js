import { defineLook } from "../record";

export default defineLook({
  id: "edition",
  name: "Edition",
  tier: "safe",
  fits: ["formal","academic","long-career"],
  summary: "A centred head and small labels in a left rail: the most formal page with a rail.",
  head: "centred",
  body: "rail",
  section: "caps",
  entry: "stack",
  tags: "run",
  bullet: "dash",
  pairs: [
    ["Fraunces","Source Serif 4"],
    ["Newsreader","Newsreader"],
    ["EB Garamond","IBM Plex Sans"],
  ],
  colours: [
    ["#542a57","#704672"],
    ["#183356","#2e496b"],
    ["#1d4e2b","#3c6a46"],
    ["#7f1e30","#9d404c"],
    ["#005459","#1d7074"],
    ["#2c2e33","#53555b"],
  ],
  size: 14,
  css: `--l-pad: 62px; --l-sec: 18px;
  --l-rail: 168px;
  .r-heading { font-size: 12.8px; letter-spacing: 0.05em; }
  .r-name { font-size: calc(42px * var(--l-nm)); font-weight: 500; }
  .r-zoom::before { content: ""; display: block; block-size: 14px; margin-inline: calc(-1 * var(--r-pad-x) / var(--r-zoom, 1)); margin-block-end: 10px; background: var(--r-primary); }`,
});
