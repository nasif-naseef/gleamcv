import { defineLook } from "../record";

export default defineLook({
  id: "stamp",
  name: "Stamp",
  tier: "daring",
  fits: ["creative", "first-job"],
  summary: "The head sits in a postage stamp frame with a perforated edge; for illustrators and makers.",
  head: "photo-start",
  body: "side-end",
  section: "plain",
  entry: "rule",
  tags: "run",
  bullet: "diamond",
  pairs: [
    ["Fraunces", "Work Sans"],
    ["Newsreader", "Instrument Sans"],
    ["Mona Sans", "Source Serif 4"],
  ],
  colours: [
    ["#1c1c1c", "#9e2b25"],
    ["#1a2233", "#2b5fa8"],
    ["#2a1d28", "#a03a78"],
    ["#1b2a22", "#2f7d57"],
    ["#2b2418", "#a3701a"],
    ["#222127", "#5b4bb3"],
  ],
  size: 13.7,
  css: `--l-pad: 54px;
  --l-side: 186px;
  header { padding: 30px 34px 28px; border: 10px dotted var(--r-primary); box-shadow: inset 0 0 0 6px #fff, inset 0 0 0 8px var(--r-primary); }
  .r-name { font-size: calc(44px * var(--l-nm)); }
  .r-contacts { margin-block-start: 14px; }
  .r-heading { font-size: 18px; color: var(--r-primary); }`,
});
