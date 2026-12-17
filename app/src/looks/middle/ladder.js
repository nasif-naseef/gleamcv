import { defineLook } from "../record";

export default defineLook({
  id: "ladder",
  name: "Ladder",
  tier: "middle",
  fits: ["next-job", "tech"],
  summary: "A deep coloured card holds the name and contacts, and each job has a thick line down its side.",
  head: "plain",
  body: "one",
  section: "big",
  entry: "indent",
  tags: "columns",
  bullet: "chevron",
  pairs: [
    ["Space Grotesk", "IBM Plex Sans"],
    ["Archivo", "Libre Franklin"],
    ["Mona Sans", "Atkinson Hyperlegible"],
  ],
  colours: [
    ["#393f9d", "#535eb9"],
    ["#334a62", "#546b84"],
    ["#005d8b", "#04729e"],
    ["#005136", "#297257"],
    ["#005366", "#127285"],
    ["#784e00", "#9b7233"],
  ],
  size: 13.8,
  css: `--l-size: 13.8px; --l-pad: 52px; --l-sec: 12px; --l-ent: 7px; line-height: 1.34;
  header, .r-contacts { margin-inline: -26px; padding-inline: 26px; background: var(--r-primary); }
  header { padding-block: 18px 2px; border-start-start-radius: 12px; border-start-end-radius: 12px; }
  .r-contacts { margin-block-start: 0; padding-block: 6px 16px; border-end-start-radius: 12px; border-end-end-radius: 12px; }
  .r-name, .r-role, .r-summary, .r-contacts, .r-contacts a { color: #fff; }
  .r-name { font-size: calc(46px * var(--l-nm)); font-weight: 700; letter-spacing: -0.04em; }
  .r-heading { font-size: 22px; color: var(--l-ink); }
  .r-items > article { border-inline-start-width: 5px; }`,
});
