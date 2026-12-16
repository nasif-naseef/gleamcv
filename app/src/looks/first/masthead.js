import { defineLook } from "../record";

export default defineLook({
  id: "masthead",
  name: "Masthead",
  tier: "safe",
  fits: ["long-career", "formal", "academic"],
  summary: "A centred serif page for long careers and formal fields.",
  head: "centred",
  body: "one",
  section: "lined",
  entry: "stack",
  tags: "dots",
  bullet: "dot",
  pairs: [
    ["Source Serif 4", "Source Serif 4"],
    ["Fraunces", "Newsreader"],
    ["Source Serif 4", "Libre Franklin"],
  ],
  colours: [
    ["#183356", "#2e496b"],
    ["#7f1e30", "#9d404c"],
    ["#1d4e2b", "#3c6a46"],
    ["#2c2e33", "#53555b"],
    ["#542a57", "#704672"],
    ["#005459", "#1d7074"],
  ],
  size: 13.8,
  css: `--l-pad: 82px;
  .r-skills { justify-content: center; }
  .r-section { text-align: start; }`,
});
