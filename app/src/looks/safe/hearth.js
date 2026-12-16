import { defineLook } from "../record";

export default defineLook({
  id: "hearth",
  name: "Hearth",
  tier: "safe",
  fits: ["care","first-job","next-job"],
  summary: "A centred head over a left column, with ruled section names and a warm serif.",
  head: "centred",
  body: "side-start",
  section: "lined",
  entry: "stack",
  tags: "run",
  bullet: "dot",
  pairs: [
    ["Fraunces","Literata"],
    ["Newsreader","Instrument Sans"],
    ["Source Serif 4","Work Sans"],
  ],
  colours: [
    ["#934319","#aa5c37"],
    ["#1d4e2b","#3c6a46"],
    ["#542a57","#704672"],
    ["#005459","#1d7074"],
    ["#183356","#2e496b"],
    ["#982f49","#b04b60"],
  ],
  size: 13.8,
  css: `--l-pad: 56px;
  --l-side: 206px;
  .r-name { font-weight: 500; }
  .r-heading { font-size: 14.5px; }`,
});
