import { defineLook } from "../record";

export default defineLook({
  id: "field",
  name: "Field",
  tier: "safe",
  fits: ["tech","next-job","creative"],
  summary: "The head lines up with the text column, and dates sit in a quiet column at the left.",
  head: "aligned",
  body: "one",
  section: "caps",
  entry: "dates-start",
  tags: "run",
  bullet: "dash",
  pairs: [
    ["Space Grotesk","Instrument Sans"],
    ["Libre Franklin","Libre Franklin"],
    ["Fraunces","IBM Plex Sans"],
  ],
  colours: [
    ["#00437f","#2766a1"],
    ["#365b1e","#53783e"],
    ["#784e00","#9b7233"],
    ["#6a3975","#83548e"],
    ["#005459","#1d7074"],
    ["#444e5e","#5f6a7a"],
  ],
  size: 13.4,
  css: `--l-sec: 20px; --l-ent: 9px; --l-hd: 7px; --l-bul: 2px; line-height: 1.38; --l-date: 116px;
  --l-pad: 48px;
  .r-heading { font-size: 12.8px; font-weight: 700; }
  .r-dates { font-size: 0.9em; color: var(--l-soft); }`,
});
