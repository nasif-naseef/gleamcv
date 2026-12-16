import { defineLook } from "../record";

export default defineLook({
  id: "foundry",
  name: "Foundry",
  tier: "safe",
  fits: ["formal","long-career","tech"],
  summary: "Name at the left, contacts stacked at the right, underlined section names and the date under each title.",
  head: "split",
  body: "one",
  section: "rule-under",
  entry: "date-under",
  tags: "run",
  bullet: "dash",
  pairs: [
    ["Archivo","IBM Plex Sans"],
    ["Fraunces","Work Sans"],
    ["Libre Franklin","Atkinson Hyperlegible"],
  ],
  colours: [
    ["#444e5e","#5f6a7a"],
    ["#1d4e2b","#3c6a46"],
    ["#934319","#aa5c37"],
    ["#393f9d","#535eb9"],
    ["#982f49","#b04b60"],
    ["#005459","#1d7074"],
  ],
  size: 13.8,
  css: `--l-sec: 21px; --l-ent: 12px; --l-hd: 8px; --l-bul: 2px; line-height: 1.42;
  --l-pad: 58px;
  .r-zoom { grid-template-columns: minmax(0, 1fr) 205px; column-gap: 30px; }
  .r-heading { font-size: 14.5px; }`,
});
