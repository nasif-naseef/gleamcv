import { defineLook } from "../record";

export default defineLook({
  id: "elm",
  name: "Elm",
  tier: "safe",
  fits: ["next-job","care","first-job"],
  summary: "Section names run in with the text beside them, and each job sits between two hairlines.",
  head: "plain",
  body: "one",
  section: "run-in",
  entry: "rule",
  tags: "run",
  bullet: "dot",
  pairs: [
    ["Newsreader","Source Serif 4"],
    ["Instrument Sans","Work Sans"],
    ["Fraunces","Literata"],
  ],
  colours: [
    ["#08633d","#307954"],
    ["#183356","#2e496b"],
    ["#934319","#aa5c37"],
    ["#542a57","#704672"],
    ["#2c2e33","#53555b"],
    ["#982f49","#b04b60"],
  ],
  size: 13.8,
  css: `--l-sec: 20px; --l-ent: 11px; --l-hd: 8px; --l-bul: 2px; line-height: 1.42;
  --l-pad: 52px;
  .r-name { font-weight: 500; }
  .r-heading { font-size: 15px; }`,
});
