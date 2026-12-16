import { defineLook } from "../record";

export default defineLook({
  id: "ground",
  name: "Ground",
  tier: "safe",
  fits: ["first-job","care","next-job"],
  summary: "Section names sit on a ruled line, and each job hangs from a thin line at the left.",
  head: "plain",
  body: "one",
  section: "lined",
  entry: "indent",
  tags: "run",
  bullet: "dot",
  pairs: [
    ["Work Sans","Work Sans"],
    ["Source Serif 4","IBM Plex Sans"],
    ["Fraunces","Newsreader"],
  ],
  colours: [
    ["#005d8b","#04729e"],
    ["#542a57","#704672"],
    ["#365b1e","#53783e"],
    ["#444e5e","#5f6a7a"],
    ["#934319","#aa5c37"],
    ["#1d4e2b","#3c6a46"],
  ],
  size: 13.8,
  css: `--l-sec: 21px; --l-ent: 12px; --l-hd: 8px; --l-bul: 2px;
  --l-pad: 60px;
  .r-heading { font-size: 14.5px; }`,
});
