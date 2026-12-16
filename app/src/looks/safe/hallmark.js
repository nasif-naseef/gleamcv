import { defineLook } from "../record";

export default defineLook({
  id: "hallmark",
  name: "Hallmark",
  tier: "safe",
  fits: ["formal","academic","next-job"],
  summary: "A centred head, underlined section names and a dates column at the left of each job.",
  head: "centred",
  body: "one",
  section: "rule-under",
  entry: "dates-start",
  tags: "run",
  bullet: "dash",
  pairs: [
    ["Newsreader","Literata"],
    ["Libre Franklin","IBM Plex Serif"],
    ["EB Garamond","Work Sans"],
  ],
  colours: [
    ["#183356","#2e496b"],
    ["#542a57","#704672"],
    ["#08633d","#307954"],
    ["#784e00","#9b7233"],
    ["#2c2e33","#53555b"],
    ["#7f1e30","#9d404c"],
  ],
  size: 13.8,
  css: `--l-pad: 62px;
  .r-name { font-size: calc(42px * var(--l-nm)); font-weight: 500; }
  .r-heading { font-size: 14.5px; }`,
});
