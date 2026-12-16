import { defineLook } from "../record";

export default defineLook({
  id: "ashlar",
  name: "Ashlar",
  tier: "safe",
  fits: ["formal","academic","long-career"],
  summary: "Nameplate rules, hairlines above each section and jobs set on one line with their dates.",
  head: "rules",
  body: "one",
  section: "rule-above",
  entry: "inline",
  tags: "run",
  bullet: "dash",
  pairs: [
    ["EB Garamond","Libre Franklin"],
    ["Source Serif 4","Instrument Sans"],
    ["Newsreader","Literata"],
  ],
  colours: [
    ["#183356","#2e496b"],
    ["#08633d","#307954"],
    ["#7f1e30","#9d404c"],
    ["#784e00","#9b7233"],
    ["#444e5e","#5f6a7a"],
    ["#542a57","#704672"],
  ],
  size: 13.8,
  css: `--l-sec: 17px; --l-ent: 10px; --l-hd: 7px; --l-bul: 2px; line-height: 1.38;
  --l-pad: 52px;
  .r-name { font-weight: 500; }
  .r-heading { font-size: 14.5px; }`,
});
