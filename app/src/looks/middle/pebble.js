import { defineLook } from "../record";

export default defineLook({
  id: "pebble",
  name: "Pebble",
  tier: "middle",
  fits: ["creative", "first-job"],
  summary: "A round portrait and every job set on its own soft rounded card.",
  head: "photo-start",
  body: "one",
  section: "plain",
  entry: "outlined",
  tags: "tinted",
  bullet: "dot",
  pairs: [
    ["Mona Sans", "Work Sans"],
    ["Space Grotesk", "Literata"],
    ["Archivo", "Source Serif 4"],
  ],
  colours: [
    ["#00437f", "#2766a1"],
    ["#831826", "#a84348"],
    ["#0050a2", "#2569b8"],
    ["#365b1e", "#53783e"],
    ["#9e2d52", "#b94d6c"],
    ["#7e4b00", "#a16e2b"],
  ],
  size: 13.8,
  css: `--l-size: 13.8px; line-height: 1.34; --l-pad: 50px; --l-sec: 8px; --l-ent: 4px; --l-hd: 12px;
  .r-photo { width: 76px; height: 76px; }
  .r-name { font-size: calc(36px * var(--l-nm)); font-weight: 700; }
  .r-items > article { border: 0; background: var(--l-tint); border-radius: 14px; padding: 6px 12px 7px; box-shadow: none; }
  .r-heading { font-size: 18px; }`,
});
