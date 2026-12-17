import { defineLook } from "../record";

export default defineLook({
  id: "beacon",
  name: "Beacon",
  tier: "safe",
  fits: ["care", "next-job", "formal"],
  summary: "A centred head with the name in large light type, then a clean two-column page of work and facts.",
  head: "centred",
  body: "side-end",
  section: "plain",
  entry: "stack",
  tags: "list",
  bullet: "dash",
  pairs: [
    ["IBM Plex Sans", "Atkinson Hyperlegible"],
    ["Source Serif 4", "IBM Plex Sans"],
    ["Libre Franklin", "Literata"],
  ],
  colours: [
    ["#0b5d7a", "#2a82a3"],
    ["#1f4e79", "#3d78ad"],
    ["#23603a", "#3f8359"],
    ["#444e5e", "#5f6a7a"],
    ["#6a3975", "#83548e"],
    ["#8a4a10", "#a9641f"],
  ],
  size: 14.2,
  css: `--l-pad: 54px; --l-side: 190px; --l-colgap: 40px;
  --l-sec: 18px; --l-ent: 12px; line-height: 1.46;
  .r-name { font-size: calc(54px * var(--l-nm)); font-weight: 300; letter-spacing: -0.035em; }
  .r-role { font-size: 17px; color: var(--r-primary); font-weight: 500; }
  .r-contacts { padding-block-end: 16px; border-block-end: 1px solid var(--l-rule); }
  .r-heading { font-size: 15px; }
  .r-side { padding-inline-start: 22px; border-inline-start: 1px solid var(--l-rule); }
  .r-main { font-size: 1.14em; }`,
});
