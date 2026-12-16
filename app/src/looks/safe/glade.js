import { defineLook } from "../record";

export default defineLook({
  id: "glade",
  name: "Glade",
  tier: "safe",
  fits: ["care","next-job","first-job"],
  summary: "A round photo before the name, a left column for skills and education, and hairlines between sections.",
  head: "photo-start",
  body: "side-start",
  section: "rule-above",
  entry: "stack",
  tags: "run",
  bullet: "dot",
  pairs: [
    ["Fraunces","Source Serif 4"],
    ["Atkinson Hyperlegible","Atkinson Hyperlegible"],
    ["Mona Sans","Instrument Sans"],
  ],
  colours: [
    ["#005459","#1d7074"],
    ["#982f49","#b04b60"],
    ["#08633d","#307954"],
    ["#183356","#2e496b"],
    ["#784e00","#9b7233"],
    ["#6a3975","#83548e"],
  ],
  size: 14.4,
  css: `--l-sec: 20px; --l-ent: 12px; --l-hd: 7px; --l-bul: 3px; line-height: 1.46;
  --l-pad: 54px;
  --l-side: 206px;
  .r-heading { font-size: 14.5px; }
  .r-side { padding-inline-end: 20px; border-inline-end: 5px solid var(--r-secondary); margin-inline-end: -4px; }
  .r-main { font-size: 1.12em; }`,
});
