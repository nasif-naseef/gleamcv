import { defineLook } from "../record";

export default defineLook({
  id: "quote",
  name: "Quote",
  tier: "daring",
  fits: ["creative", "next-job"],
  summary: "Your opening sentence set large as a pull quote, with the rest of the page quiet beneath it.",
  head: "plain",
  body: "one",
  section: "caps",
  entry: "dates-start",
  tags: "dots",
  bullet: "dash",
  pairs: [
    ["Instrument Serif", "Instrument Sans"],
    ["Newsreader", "Work Sans"],
    ["Fraunces", "Libre Franklin"],
  ],
  colours: [
    ["#2b1d1a", "#b3321d"],
    ["#1b2430", "#2a63c4"],
    ["#26182a", "#9b2f8a"],
    ["#14261d", "#1f7a4d"],
    ["#2a2012", "#b86400"],
    ["#1d1d22", "#c0243b"],
  ],
  size: 13.7,
  css: `--l-pad: 62px;
  .r-name { font-size: calc(30px * var(--l-nm)); font-weight: 600; letter-spacing: -0.02em; }
  .r-role { font-size: 15px; margin-block-start: 4px; }
  .r-summary { order: -1; margin-block: 0 22px; padding-block-start: 18px; border-block-start: 5px solid var(--r-secondary); max-inline-size: none; font-family: var(--r-head); word-spacing: var(--l-wsh, 0em); font-size: 31px; font-weight: 400; font-style: italic; line-height: 1.22; letter-spacing: -0.012em; color: var(--r-primary); }
  .r-contacts { margin-block-start: 10px; }
  .r-heading { color: var(--r-primary); font-size: 12.7px; }
  .r-heading::before { content: ""; display: inline-block; inline-size: 18px; block-size: 3px; margin-inline-end: 8px; vertical-align: middle; background: var(--r-secondary); }
  .r-dates { color: var(--l-soft); font-weight: 500; }`,
});
