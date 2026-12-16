import { defineLook } from "../record";

export default defineLook({
  id: "birch",
  name: "Birch",
  tier: "safe",
  fits: ["creative","first-job","academic"],
  summary: "A short bar under the name, and each job hangs from a thin line.",
  head: "underbar",
  body: "one",
  section: "plain",
  entry: "indent",
  tags: "outline",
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
  css: `--l-sec: 20px; --l-ent: 11px; --l-hd: 8px; --l-bul: 2px; line-height: 1.42;
  --l-pad: 52px;
  .r-heading { font-size: 16px; }
  .r-items > article { border-inline-start-color: var(--r-secondary); }
  .r-items > article { border-inline-start-width: 4px; padding-inline-start: 18px; }`,
});
