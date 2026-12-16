import { defineLook } from "../record";

export default defineLook({
  id: "chapter",
  name: "Chapter",
  tier: "safe",
  fits: ["academic","care","formal"],
  summary: "Small capital labels in a left rail, with dates tucked under each title.",
  head: "lead-line",
  body: "rail",
  section: "caps",
  entry: "date-under",
  tags: "dots",
  bullet: "dot",
  pairs: [
    ["Source Serif 4","Source Serif 4"],
    ["Fraunces","IBM Plex Sans"],
    ["Libre Franklin","Literata"],
  ],
  colours: [
    ["#005459","#1d7074"],
    ["#7f1e30","#9d404c"],
    ["#183356","#2e496b"],
    ["#365b1e","#53783e"],
    ["#542a57","#704672"],
    ["#444e5e","#5f6a7a"],
  ],
  size: 14,
  css: `--l-pad: 62px;
  --l-rail: 156px;
  .r-name { font-weight: 500; }
  .r-role { font-style: italic; font-weight: 400; }
  .r-heading { font-size: 12.8px; }`,
});
