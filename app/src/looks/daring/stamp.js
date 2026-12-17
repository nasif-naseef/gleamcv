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
  css: `--l-bul: 2px; --l-ent: 8px; --l-sec: 14px; line-height: 1.38; --l-pad: 54px;
  --l-side: 186px;
  header { padding: 28px 34px 26px; border: 12px solid transparent; background: linear-gradient(#fff, #fff) padding-box, radial-gradient(circle at 50% 50%, #fff 0 4px, var(--l-tint-2) 4.5px) 0 0 / 16px 16px border-box; box-shadow: inset 0 0 0 2px var(--r-primary); }
  .r-name { font-size: calc(44px * var(--l-nm)); }
  .r-contacts { margin-block-start: 14px; }
  .r-heading { font-size: 18px; color: var(--r-primary); }`,
});
