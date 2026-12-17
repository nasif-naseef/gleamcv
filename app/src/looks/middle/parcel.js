import { defineLook } from "../record";

export default defineLook({
  id: "parcel",
  name: "Parcel",
  tier: "middle",
  fits: ["creative", "next-job"],
  summary: "A round portrait, solid section tabs, and a boxed label of facts at the end of the page.",
  head: "photo-start",
  body: "side-end",
  section: "tab",
  entry: "date-under",
  tags: "list",
  bullet: "chevron",
  pairs: [
    ["Libre Franklin", "Libre Franklin"],
    ["Fraunces", "Work Sans"],
    ["Archivo", "Instrument Sans"],
  ],
  colours: [
    ["#334a62", "#546b84"],
    ["#005d8b", "#04729e"],
    ["#005136", "#297257"],
    ["#005366", "#127285"],
    ["#784e00", "#9b7233"],
    ["#973023", "#b24e40"],
  ],
  size: 13.8,
  css: `--l-size: 13.8px; line-height: 1.36; --l-pad: 52px; --l-side: 244px; --l-colgap: 30px; --l-sec: 40px; --l-ent: 26px;
  .r-photo { width: 88px; height: 88px; }
  .r-name { font-size: calc(48px * var(--l-nm)); font-weight: 700; }
  .r-side { background: var(--l-tint); border: 2px solid var(--l-rule); border-radius: 10px; padding: 18px 18px 20px; }
  .r-side .r-col { gap: 18px; }
  .r-heading { font-size: 14px; }
  .r-main { font-size: 1.22em; line-height: 1.44; }`,
});
