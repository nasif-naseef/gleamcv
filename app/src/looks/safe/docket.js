import { defineLook } from "../record";

export default defineLook({
  id: "docket",
  name: "Docket",
  tier: "safe",
  fits: ["formal","long-career","academic"],
  summary: "Contacts stacked at the right of the head, like the front of a case file.",
  head: "split",
  body: "one",
  section: "caps",
  entry: "dates-start",
  tags: "run",
  bullet: "dash",
  pairs: [
    ["IBM Plex Serif","IBM Plex Serif"],
    ["Libre Franklin","IBM Plex Sans"],
    ["Archivo","Literata"],
  ],
  colours: [
    ["#183356","#2e496b"],
    ["#7f1e30","#9d404c"],
    ["#2c2e33","#53555b"],
    ["#1d4e2b","#3c6a46"],
    ["#005459","#1d7074"],
    ["#542a57","#704672"],
  ],
  size: 13.8,
  css: `--l-sec: 20px; --l-ent: 11px; --l-hd: 8px; --l-bul: 2px; line-height: 1.42;
  --l-pad: 52px;
  .r-zoom { grid-template-columns: minmax(0, 1fr) 224px; column-gap: 24px; }
  .r-contacts { overflow-wrap: break-word; padding-inline-start: 16px; font-size: 0.94em; }
  .r-contacts a { overflow-wrap: break-word; }
  .r-heading { font-size: 12.8px; font-weight: 700; }
  .r-name { font-weight: 600; overflow-wrap: normal; }
  .r-contacts { background: var(--r-primary); color: #fff; border: 0; padding: 12px 14px; }
  .r-contacts a { color: #fff; }`,
});
