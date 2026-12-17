import { defineLook } from "../record";

export default defineLook({
  id: "initial",
  name: "Initial",
  tier: "daring",
  fits: ["creative", "formal"],
  summary: "The first letter of your name is set huge in colour, and the rest of the page is plain and ruled.",
  head: "plain",
  body: "one",
  section: "rule-under",
  entry: "inline",
  tags: "run",
  bullet: "dash",
  pairs: [
    ["Fraunces", "Work Sans"],
    ["Newsreader", "Instrument Sans"],
    ["Instrument Serif", "Libre Franklin"],
  ],
  colours: [
    ["#1d1a1a", "#c0392b"],
    ["#13243a", "#2a6bc2"],
    ["#2a1830", "#a2379a"],
    ["#14291d", "#217a4a"],
    ["#2e2310", "#b46a0a"],
    ["#232038", "#5d4fc9"],
  ],
  size: 13.5,
  css: `--l-bul: 2px; --l-ent: 8px; --l-sec: 14px; line-height: 1.38; --l-size: 13.5px;
  --l-pad: 62px;
  .r-name { font-size: calc(54px * var(--l-nm)); font-weight: 600; letter-spacing: -0.03em; }
  .r-name::first-letter { font-size: 1.6em; font-weight: 800; color: var(--r-secondary); }
  .r-role { font-size: 17px; }
  .r-heading { font-size: 19px; font-weight: 600; border-block-end: 3px solid var(--l-ink); }
  .r-item-title { font-size: 1.04em; }`,
});
