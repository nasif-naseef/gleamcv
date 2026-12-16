import { defineLook } from "../record";

export default defineLook({
  id: "cloister",
  name: "Cloister",
  tier: "safe",
  fits: ["academic","formal","long-career"],
  summary: "A centred head over a main column, with a ruled side column for the short facts.",
  head: "centred",
  body: "side-end",
  section: "rule-under",
  entry: "rule",
  tags: "list",
  bullet: "dash",
  pairs: [
    ["Newsreader","Libre Franklin"],
    ["Source Serif 4","Source Serif 4"],
    ["Fraunces","Literata"],
  ],
  colours: [
    ["#1d4e2b","#3c6a46"],
    ["#183356","#2e496b"],
    ["#7f1e30","#9d404c"],
    ["#542a57","#704672"],
    ["#005459","#1d7074"],
    ["#2c2e33","#53555b"],
  ],
  size: 14,
  css: `--l-pad: 58px;
  --l-side: 185px;
  .r-name { font-size: calc(40px * var(--l-nm)); font-weight: 500; }
  .r-section { text-align: start; }
  .r-heading { font-size: 14.5px; }
  .r-main { font-size: 1.14em; line-height: 1.5; }`,
});
