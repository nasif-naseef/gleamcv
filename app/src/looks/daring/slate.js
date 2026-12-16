import { defineLook } from "../record";

export default defineLook({
  id: "slate",
  name: "Slate",
  tier: "daring",
  fits: ["creative", "next-job"],
  summary: "A clapperboard head with a striped edge, and every date set in its own small block; for film crews.",
  head: "band",
  body: "one",
  section: "plain",
  entry: "dates-start",
  tags: "run",
  bullet: "square",
  pairs: [
    ["Barlow Condensed", "Work Sans"],
    ["Mona Sans", "Instrument Sans"],
    ["Archivo", "Source Serif 4"],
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
  css: `--l-sec: 9px; --l-bul: 2px; --l-hd: 5px; --l-ent: 9px; line-height: 1.36; --l-pad: 54px;
  --l-date: 128px;
  .r-contacts { padding-block-end: 0; }
  .r-contacts::after { content: ""; flex: 0 0 100%; display: block; block-size: 14px; margin-block-start: 10px; background: repeating-linear-gradient(135deg, #fff 0 22px, var(--l-band) 22px 44px); }
  .r-name { font-size: calc(42px * var(--l-nm)); font-weight: 800; }
  .r-dates { align-self: start; inline-size: fit-content; padding: 2px 9px; background: var(--l-tint-2); color: var(--l-ink); }
  .r-heading { font-size: 19px; font-weight: 800; color: var(--r-primary); }`,
});
