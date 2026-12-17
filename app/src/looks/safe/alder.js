import { defineLook } from "../record";

export default defineLook({
  id: "alder",
  name: "Alder",
  tier: "safe",
  fits: ["next-job", "formal", "long-career"],
  summary: "A pale band holds the name, with dates in their own column and no other colour on the page.",
  head: "band",
  body: "one",
  section: "run-in",
  entry: "dates-start",
  tags: "run",
  bullet: "dash",
  pairs: [
    ["Instrument Sans", "Instrument Sans"],
    ["Source Serif 4", "IBM Plex Sans"],
    ["Work Sans", "Literata"],
  ],
  colours: [
    ["#1f4e79", "#3d78ad"],
    ["#23603a", "#3f8359"],
    ["#7f1e30", "#a04353"],
    ["#444e5e", "#5f6a7a"],
    ["#6a3975", "#83548e"],
    ["#8a4a10", "#a9641f"],
  ],
  size: 13.9,
  css: `--l-pad: 54px;
  --l-sec: 17px; --l-ent: 10px; --l-hd: 7px; line-height: 1.44;
  --l-band: color-mix(in srgb, var(--r-primary) 9%, #fff);
  --l-band-ink: var(--l-ink);
  --l-band-soft: var(--l-soft);
  .r-name { font-size: calc(42px * var(--l-nm)); font-weight: 600; letter-spacing: -0.03em; }
  .r-role { color: var(--r-primary); font-size: 17px; }
  .r-summary { color: var(--l-ink); }
  .r-contacts a { color: var(--l-soft); }
  .r-body { margin-block-start: 18px; }
  .r-heading { font-size: 15px; }`,
});
