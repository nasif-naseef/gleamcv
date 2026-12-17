import { defineLook } from "../record";

export default defineLook({
  id: "verso",
  name: "Verso",
  tier: "daring",
  fits: ["creative", "tech"],
  summary: "A big bold name on the left and a ruled column of contacts on the right, over thick section rules.",
  head: "split",
  body: "side-end",
  section: "rule-under",
  entry: "stack",
  tags: "dots",
  bullet: "chevron",
  pairs: [
    ["Archivo", "Instrument Sans"],
    ["Libre Franklin", "Work Sans"],
    ["Mona Sans", "IBM Plex Sans"],
  ],
  colours: [
    ["#14181f", "#d6381e"],
    ["#0d2540", "#1767c9"],
    ["#241329", "#b3237b"],
    ["#10281b", "#08804a"],
    ["#2e1f0a", "#c06500"],
    ["#1d1a33", "#5e44c9"],
  ],
  size: 13.7,
  css: `--l-pad: 56px;
  --l-side: 196px;
  .r-zoom { grid-template-columns: minmax(0, 1fr) 236px; column-gap: 40px; }
  .r-name { font-size: calc(62px * var(--l-nm)); font-weight: 800; line-height: 0.96; letter-spacing: -0.04em; }
  .r-role { font-size: 19px; font-weight: 600; letter-spacing: -0.01em; }
  .r-contacts { border-inline-start: 4px solid var(--r-secondary); padding-inline-start: 16px; margin-block-start: 8px; font-size: 0.96em; color: var(--l-ink); }
  .r-header { gap: 24px; align-items: flex-start; }
  .r-photo { order: -1; inline-size: 104px; block-size: 104px; border-radius: 0; }
  .r-heading { border-block-end-width: 3px; font-size: 17px; }`,
});
