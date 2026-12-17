import { defineLook } from "../record";

export default defineLook({
  id: "journal",
  name: "Journal",
  tier: "middle",
  fits: ["creative", "academic"],
  summary: "A centred serif name on a pale card, then each job with its dates in a column of its own.",
  head: "centred",
  body: "one",
  section: "lined",
  entry: "dates-start",
  tags: "dots",
  bullet: "dash",
  pairs: [
    ["Newsreader", "Source Serif 4"],
    ["Fraunces", "Instrument Sans"],
    ["EB Garamond", "Libre Franklin"],
  ],
  colours: [
    ["#831826", "#a84348"],
    ["#0050a2", "#2569b8"],
    ["#365b1e", "#53783e"],
    ["#9e2d52", "#b94d6c"],
    ["#7e4b00", "#a16e2b"],
    ["#662162", "#894684"],
  ],
  size: 13.8,
  css: `--l-size: 13.8px; line-height: 1.34; --l-pad: 52px; --l-sec: 10px; --l-ent: 6px; --l-date: 118px;
  .r-name { font-size: calc(36px * var(--l-nm)); font-weight: 500; color: var(--r-primary); }
  header, .r-contacts { margin-inline: -26px; padding-inline: 26px; background: var(--l-tint-2); }
  header { padding-block: 14px 2px; border-start-start-radius: 10px; border-start-end-radius: 10px; }
  .r-contacts { margin-block-start: 0; padding-block: 6px 12px; border-end-start-radius: 10px; border-end-end-radius: 10px; color: var(--l-ink); }
  .r-dates { color: var(--r-secondary); font-weight: 600; }
  .r-heading { font-size: 17px; }`,
});
