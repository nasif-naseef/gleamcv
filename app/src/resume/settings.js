// The page settings a person can change on the Look screen, written down once. The resume model
// (PAGE_OPTIONS), the Look screen, fit to page in the editor and the engine's fit (the command
// line and the AI tools) all read this list, so a setting or a value is added in one place.
// Plain data with no imports, so anything may read it without a cycle.
//
//   values   every allowed value, the default first (what a resume without the setting gets)
//   labels   what the Look screen calls each value
//   shown    the order the Look screen shows them in
//   tighten  for the settings fit to page may change: roomiest to tightest
export const PAGE_SETTINGS = {
  size: {
    label: "Text size",
    values: ["medium", "small", "large"],
    labels: { small: "Small", medium: "Medium", large: "Large" },
    shown: ["small", "medium", "large"],
    tighten: ["large", "medium", "small"],
  },
  spacing: {
    label: "Spacing",
    values: ["normal", "compact", "relaxed"],
    labels: { compact: "Tight", normal: "Normal", relaxed: "Roomy" },
    shown: ["compact", "normal", "relaxed"],
    tighten: ["relaxed", "normal", "compact"],
  },
  margins: {
    label: "Margins",
    values: ["normal", "narrow", "wide"],
    labels: { narrow: "Narrow", normal: "Normal", wide: "Wide" },
    shown: ["narrow", "normal", "wide"],
    tighten: ["wide", "normal", "narrow"],
  },
  align: {
    label: "Header alignment",
    values: ["left", "center"],
    labels: { left: "Left", center: "Centred" },
    shown: ["left", "center"],
  },
  photo: {
    label: "Photo",
    values: ["auto", "round", "square", "hidden"],
    labels: { auto: "Auto", round: "Round", square: "Square", hidden: "Off" },
    shown: ["auto", "round", "square", "hidden"],
  },
  // The sheet (paper.js). A4 first, so a resume saved before this stays A4.
  paper: {
    label: "Paper",
    values: ["a4", "letter"],
    labels: { a4: "A4", letter: "US Letter" },
    shown: ["a4", "letter"],
  },
};

// The order fit to page tightens them in: spacing first, then the margins, then the text size.
export const FIT_ORDER = ["spacing", "margins", "size"];

// [{ value, label }] in the Look screen's order; `keep(value)` can leave some out.
export const choices = (key, keep = () => true) => PAGE_SETTINGS[key].shown.filter(keep).map((value) => ({ value, label: PAGE_SETTINGS[key].labels[value] }));
