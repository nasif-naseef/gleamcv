import { defineLook } from "../record";

export default defineLook({
  id: "keel",
  name: "Keel",
  tier: "middle",
  fits: ["care", "next-job", "formal"],
  summary: "A large serif name beside a tinted column with a coloured edge, set down the right of every page.",
  head: "plain",
  body: "tint",
  section: "bar",
  entry: "date-under",
  tags: "list",
  bullet: "chevron",
  pairs: [
    ["Newsreader", "Instrument Sans"],
    ["IBM Plex Serif", "IBM Plex Sans"],
    ["Fraunces", "Work Sans"],
  ],
  colours: [
    ["#005366", "#127285"],
    ["#784e00", "#9b7233"],
    ["#973023", "#b24e40"],
    ["#15632f", "#3c7f4d"],
    ["#00437f", "#2766a1"],
    ["#831826", "#a84348"],
  ],
  size: 14.8,
  css: `--l-size: 14.8px; line-height: 1.62; --l-pad: 54px; --l-side: 204px; --l-colgap: 44px; --l-sec: 40px; --l-ent: 28px; 
  background-image: linear-gradient(to var(--l-to), transparent calc(100% - var(--l-strip)), var(--r-secondary) 0, var(--r-secondary) calc(100% - var(--l-strip) + 6px), var(--l-tint) 0);
  .r-name { font-size: calc(58px * var(--l-nm)); font-weight: 600; letter-spacing: -0.035em; color: var(--r-primary); }
  .r-role { font-size: 19px; color: var(--l-ink); }
  .r-heading { font-size: 16px; }
  .r-main { font-size: 1.06em; }`,
});
