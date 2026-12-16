import { defineLook } from "../record";

export default defineLook({
  id: "gazette",
  name: "Gazette",
  tier: "safe",
  fits: ["formal","long-career","academic"],
  summary: "Nameplate rules, small capital headings and a ruled side column for skills and education.",
  head: "rules",
  body: "side-end",
  section: "caps",
  entry: "rule",
  tags: "list",
  bullet: "dash",
  pairs: [
    ["Libre Franklin","Source Serif 4"],
    ["Newsreader","Newsreader"],
    ["Archivo","Literata"],
  ],
  colours: [
    ["#183356","#2e496b"],
    ["#784e00","#9b7233"],
    ["#365b1e","#53783e"],
    ["#7f1e30","#9d404c"],
    ["#444e5e","#5f6a7a"],
    ["#542a57","#704672"],
  ],
  size: 14.4,
  css: `--l-sec: 27px; --l-ent: 16px; --l-hd: 8px; --l-bul: 3px; line-height: 1.5;
  --l-pad: 56px;
  --l-side: 242px;
  .r-heading { font-size: 12.8px; }
  .r-main { font-size: 1.16em; }`,
});
