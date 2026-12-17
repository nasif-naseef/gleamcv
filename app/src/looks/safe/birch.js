import { defineLook } from "../record";

export default defineLook({
  id: "birch",
  name: "Birch",
  tier: "safe",
  fits: ["creative","first-job","academic"],
  summary: "A large coloured name and large section names, with skills and school in a slim column on the right.",
  head: "underbar",
  body: "side-end",
  section: "big",
  entry: "indent",
  tags: "list",
  bullet: "dot",
  pairs: [
    ["Literata","Literata"],
    ["Fraunces","Work Sans"],
    ["Instrument Serif","Atkinson Hyperlegible"],
  ],
  colours: [
    ["#08633d","#307954"],
    ["#005d8b","#04729e"],
    ["#784e00","#9b7233"],
    ["#542a57","#704672"],
    ["#444e5e","#5f6a7a"],
    ["#7f1e30","#9d404c"],
  ],
  size: 13.8,
  css: `--l-pad: 54px; --l-sec: 18px; --l-ent: 12px; --l-hd: 7px; --l-bul: 2px; --l-side: 186px; --l-colgap: 36px; line-height: 1.42;
  .r-name { font-size: calc(58px * var(--l-nm)); font-weight: 600; color: var(--r-primary); letter-spacing: -0.035em; }
  .r-role { font-size: 19px; color: var(--l-ink); }
  .r-heading { font-size: 23px; font-weight: 600; color: var(--r-primary); }
  .r-heading::before { display: none; }
  .r-side .r-heading { font-size: 18px; }
  .r-items > article { border-inline-start-color: var(--r-secondary); }`,
});
