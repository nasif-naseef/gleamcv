import { defineLook } from "../record";

export default defineLook({
  id: "snap",
  name: "Snap",
  tier: "daring",
  fits: ["creative", "first-job"],
  summary: "A large square portrait leads the page, with a bold name and a calm side column; for faces people remember.",
  head: "photo-start",
  body: "side-end",
  section: "big",
  entry: "stack",
  tags: "run",
  bullet: "square",
  pairs: [
    ["Mona Sans", "Instrument Sans"],
    ["Fraunces", "Work Sans"],
    ["Archivo", "Libre Franklin"],
  ],
  colours: [
    ["#1d1a26", "#d4372b"],
    ["#112b3a", "#127fb3"],
    ["#2e1530", "#b5299a"],
    ["#12301f", "#13874a"],
    ["#35210b", "#c4680a"],
    ["#1a1f45", "#4b55d4"],
  ],
  size: 13.7,
  css: `--l-pad: 54px;
  --l-side: 196px;
  .r-header { gap: 30px; }
  .r-photo { inline-size: 132px; block-size: 132px; border-radius: 0; }
  .r-name { font-size: calc(52px * var(--l-nm)); font-weight: 800; line-height: 0.98; letter-spacing: -0.035em; }
  .r-role { font-size: 19px; }
  .r-summary { border-block-start: 6px solid var(--r-secondary); padding-block-start: 14px; font-size: 1.06em; }
  .r-heading { font-size: 22px; }`,
});
