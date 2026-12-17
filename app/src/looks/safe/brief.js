import { defineLook } from "../record";

export default defineLook({
  id: "brief",
  name: "Brief",
  tier: "safe",
  fits: ["formal","long-career","academic"],
  summary: "A newspaper-style nameplate over small labels, sober enough for law and finance.",
  head: "rules",
  body: "one",
  section: "caps",
  entry: "stack",
  tags: "columns",
  bullet: "dash",
  pairs: [
    ["Newsreader","Newsreader"],
    ["IBM Plex Serif","IBM Plex Sans"],
    ["Source Serif 4","Libre Franklin"],
  ],
  colours: [
    ["#2c2e33","#53555b"],
    ["#183356","#2e496b"],
    ["#7f1e30","#9d404c"],
    ["#1d4e2b","#3c6a46"],
    ["#542a57","#704672"],
    ["#005459","#1d7074"],
  ],
  size: 14,
  css: `--l-sec: 17px; --l-ent: 10px; --l-hd: 7px; --l-bul: 2px; line-height: 1.38;
  --l-pad: 48px;
  .r-name { font-weight: 500; }
  .r-heading { font-size: 12.8px; border-block-end: 1px solid var(--l-hair); padding-block-end: 3px; }
  .r-heading { background: var(--l-tint-2); padding: 3px 9px; border: 0; margin-block-end: 8px; }`,
});
