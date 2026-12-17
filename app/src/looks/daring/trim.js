import { defineLook } from "../record";

export default defineLook({
  id: "trim",
  name: "Trim",
  tier: "daring",
  fits: ["creative", "long-career"],
  summary: "Crop marks sit at the corners of the head, as on a printer's proof; for print and publication designers.",
  head: "plain",
  body: "side-start",
  section: "rule-above",
  entry: "date-under",
  tags: "run",
  bullet: "dash",
  pairs: [
    ["Mona Sans", "Source Serif 4"],
    ["Fraunces", "Instrument Sans"],
    ["Libre Franklin", "Literata"],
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
  css: `--l-sec: 10px; --l-bul: 2px; --l-ent: 8px; line-height: 1.38; --l-pad: 54px;
  --l-side: 180px;
  header { padding: 24px 38px 20px; background: linear-gradient(var(--l-ink), var(--l-ink)) left 0 top 20px / 14px 1px no-repeat, linear-gradient(var(--l-ink), var(--l-ink)) left 20px top 0 / 1px 14px no-repeat, linear-gradient(var(--l-ink), var(--l-ink)) right 0 top 20px / 14px 1px no-repeat, linear-gradient(var(--l-ink), var(--l-ink)) right 20px top 0 / 1px 14px no-repeat, linear-gradient(var(--l-ink), var(--l-ink)) left 0 bottom 20px / 14px 1px no-repeat, linear-gradient(var(--l-ink), var(--l-ink)) left 20px bottom 0 / 1px 14px no-repeat, linear-gradient(var(--l-ink), var(--l-ink)) right 0 bottom 20px / 14px 1px no-repeat, linear-gradient(var(--l-ink), var(--l-ink)) right 20px bottom 0 / 1px 14px no-repeat; }
  .r-name { font-size: calc(44px * var(--l-nm)); font-weight: 700; letter-spacing: -0.035em; }
  .r-role { font-size: 18px; font-weight: 500; color: var(--r-secondary); }
  .r-contacts { margin-inline: 38px; }
  .r-heading { font-size: 15px; }`,
});
