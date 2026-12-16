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
  size: 13.5,
  css: `--l-size: 13.5px;
  --l-sec: 14px;
  --l-ent: 9px;
  --l-hd: 6px;
  --l-pad: 56px;
  line-height: 1.4;
  .r-name { font-size: calc(44px * var(--l-nm)); font-weight: 400; letter-spacing: -0.025em; line-height: 1.02; }
  .r-role { font-size: 16px; font-weight: 600; margin-block-start: 6px; }
  .r-summary { margin-block: 16px 4px; padding-inline-start: 26px; border-inline-start: 8px solid var(--r-secondary); max-inline-size: none; font-family: var(--r-head); word-spacing: var(--l-wsh, 0em); font-size: 21.5px; font-weight: 400; font-style: italic; line-height: 1.26; letter-spacing: -0.01em; color: var(--r-primary); }
  .r-contacts { margin-block-start: 14px; }
  .r-heading { color: var(--r-primary); font-size: 17px; font-weight: 700; padding-block-end: 4px; border-block-end: 3px solid var(--r-secondary); }
  .r-dates { color: var(--r-primary); font-weight: 600; }`,
});
