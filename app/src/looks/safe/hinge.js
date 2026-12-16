import { defineLook } from "../record";

export default defineLook({
  id: "hinge",
  name: "Hinge",
  tier: "safe",
  fits: ["academic","care","first-job"],
  summary: "Small capital section names, and a narrow dates column at the left of each job.",
  head: "plain",
  body: "one",
  section: "caps",
  entry: "narrow-left",
  tags: "columns",
  bullet: "dash",
  pairs: [
    ["Source Serif 4","Source Serif 4"],
    ["Work Sans","IBM Plex Serif"],
    ["Instrument Sans","Newsreader"],
  ],
  colours: [
    ["#1d4e2b","#3c6a46"],
    ["#542a57","#704672"],
    ["#2c2e33","#53555b"],
    ["#00437f","#2766a1"],
    ["#934319","#aa5c37"],
    ["#005459","#1d7074"],
  ],
  size: 13.8,
  css: `--l-pad: 60px;
  .r-heading { font-size: 12.8px; }`,
});
