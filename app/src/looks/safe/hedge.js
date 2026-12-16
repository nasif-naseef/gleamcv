import { defineLook } from "../record";

export default defineLook({
  id: "hedge",
  name: "Hedge",
  tier: "safe",
  fits: ["first-job","next-job","tech"],
  summary: "A bar beside the name, plain section names and jobs divided by hairlines.",
  head: "tint",
  body: "one",
  section: "plain",
  entry: "rule",
  tags: "run",
  bullet: "dot",
  pairs: [
    ["Work Sans","Instrument Sans"],
    ["Literata","Libre Franklin"],
    ["Mona Sans","Source Serif 4"],
  ],
  colours: [
    ["#365b1e","#53783e"],
    ["#005d8b","#04729e"],
    ["#7f1e30","#9d404c"],
    ["#2c2e33","#53555b"],
    ["#005459","#1d7074"],
    ["#542a57","#704672"],
  ],
  size: 13.8,
  css: `--l-sec: 17px; --l-ent: 10px; --l-hd: 7px; --l-bul: 2px;
  --l-pad: 60px;
  .r-name { font-size: calc(38px * var(--l-nm)); }
  .r-heading { font-size: 15px; }
  header, .r-contacts { background: var(--r-primary); color: #fff; }
  .r-name, .r-role, .r-summary, .r-contacts, .r-contacts a { color: #fff; }
  .r-name { font-size: calc(44px * var(--l-nm)); }`,
});
