import { defineLook } from "../record";

export default defineLook({
  id: "margin",
  name: "Margin",
  tier: "middle",
  fits: ["tech", "next-job", "first-job"],
  summary: "The work in a wide column, skills and education in a tinted column beside it.",
  head: "plain",
  body: "tint",
  section: "plain",
  entry: "stack",
  tags: "list",
  bullet: "chevron",
  pairs: [
    ["Instrument Sans", "Instrument Sans"],
    ["Work Sans", "Work Sans"],
    ["Archivo", "Archivo"],
  ],
  colours: [
    ["#0050a2", "#2569b8"],
    ["#005e5f", "#157b7b"],
    ["#15632f", "#3c7f4d"],
    ["#7e4b00", "#a16e2b"],
    ["#9e2d52", "#b94d6c"],
    ["#3d424d", "#5e636e"],
  ],
  size: 14.6,
  css: `--l-pad: 52px;
  --l-side: 212px;
  --l-colgap: 40px;
  --l-sec: 37px;
  --l-ent: 28px;
  --l-bul: 6px;
  line-height: 1.62;
  --l-hd: 11px;
  .r-name { font-size: calc(50px * var(--l-nm)); font-weight: 700; }
  .r-role { font-size: 18px; }
  .r-summary { font-size: 1.04em; margin-block-start: 16px; }
  .r-main { padding-block-start: 4px; }
  .r-side .r-heading { font-size: 14px; }
  .r-heading { font-size: 16px; }
  .r-main { font-size: 1.1em; }`,
});
