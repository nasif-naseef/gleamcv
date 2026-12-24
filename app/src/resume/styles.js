// Template styles: each template has its own look (colours, font, text size,
// spacing, margins, alignment, photo), and a person's changes are kept per
// template, over that look.
//
// The theme's own fields (primary, fontFamily, size, ...) are always the style
// that prints, so the preview, the PDF and every tool read them as before.
// `styledFor` says which template they belong to. When the printed template
// changes (a pick, a new mode under "auto", or a file edited by hand), restyle
// keeps what the person changed from the old template's look in `styles[old]`
// and puts on the new template's look, with their earlier changes to it.
// A resume saved before this has no `styledFor`: it keeps its look as the
// current template's, so it prints exactly as before.
import { DEFAULT_FONT, DEFAULT_PALETTE, PAGE_OPTIONS, emptyResume } from "./model";
import { DEFAULT_MODE } from "./modes";
import { TEMPLATES, getTemplate, lookForAudience } from "./templates";

export const STYLE_KEYS = ["primary", "secondary", "activeIndex", "fontFamily", "size", "spacing", "margins", "align", "photo"];
const OPTION_KEYS = ["size", "spacing", "margins", "align", "photo"];

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

// A template's complete look.
export function templateStyle(id) {
  const { palette = 0, ...rest } = TEMPLATES[id]?.style ?? {};
  const [primary, secondary] = DEFAULT_PALETTE[palette] ?? DEFAULT_PALETTE[0];
  return {
    primary,
    secondary,
    // A world's own colours are no palette's: none is marked as chosen.
    activeIndex: rest.primary ? -1 : DEFAULT_PALETTE[palette] ? palette : 0,
    fontFamily: DEFAULT_FONT,
    ...Object.fromEntries(OPTION_KEYS.map((k) => [k, PAGE_OPTIONS[k][0]])),
    ...rest,
  };
}

// The style keys of `theme` that differ from template `id`'s look.
function diff(theme, id) {
  const base = templateStyle(id);
  return Object.fromEntries(STYLE_KEYS.filter((k) => theme[k] !== undefined && theme[k] !== base[k]).map((k) => [k, theme[k]]));
}

// What this resume changed from its template's look.
export const editedStyle = (resume) => diff(resume.theme, getTemplate(resume).id);

// Keeps only valid values: { [templateId]: { key: value } }.
export function normalizeStyles(raw) {
  if (!isObject(raw)) return {};
  const out = {};
  for (const [id, style] of Object.entries(raw)) {
    if (!Object.hasOwn(TEMPLATES, id) || !isObject(style)) continue;
    const kept = {};
    for (const k of ["primary", "secondary", "fontFamily"]) if (typeof style[k] === "string" && style[k]) kept[k] = style[k];
    if (Number.isInteger(style.activeIndex)) kept.activeIndex = style.activeIndex;
    for (const k of OPTION_KEYS) if (PAGE_OPTIONS[k].includes(style[k])) kept[k] = style[k];
    if (Object.keys(kept).length) out[id] = kept;
  }
  return out;
}

// Puts on the printed template's look if the theme's style belongs to another
// template; returns the resume unchanged otherwise.
export function restyle(resume) {
  const target = getTemplate(resume).id;
  const { theme } = resume;
  if (theme.styledFor === target) return resume;
  if (!TEMPLATES[theme.styledFor]) return { ...resume, theme: { ...theme, styledFor: target } };
  const { [target]: saved = {}, ...styles } = theme.styles ?? {};
  const left = diff(theme, theme.styledFor);
  if (Object.keys(left).length) styles[theme.styledFor] = left;
  else delete styles[theme.styledFor];
  return { ...resume, theme: { ...theme, ...templateStyle(target), ...saved, styledFor: target, styles } };
}

// Puts a card (deal.js) on the resume: its template (with that template's look), then the
// card's colours, font and spacing as the person's changes to that template.
export function applyCard(resume, c) {
  if (typeof c?.template !== "string" || !Object.hasOwn(TEMPLATES, c.template)) return resume;
  const moved = restyle({ ...resume, theme: { ...resume.theme, template: c.template } });
  const { primary, secondary, fontFamily, size, spacing, margins, align } = c;
  const changed = c.change || primary !== moved.theme.primary || secondary !== moved.theme.secondary;
  return {
    ...moved,
    theme: { ...moved.theme, primary, secondary, fontFamily, size, spacing, margins, align, ...(changed ? { activeIndex: -1 } : {}) },
  };
}

// Back to the template's own look.
export const resetStyle = (resume) => ({ ...resume, theme: { ...resume.theme, ...templateStyle(getTemplate(resume).id) } });

// A resume made from scratch for an audience starts on that audience's template (templates.js).
// One saved before there were audience templates keeps "auto" and prints as it always did.
export function newResume(paper, mode = DEFAULT_MODE) {
  const resume = emptyResume(paper);
  return restyle({ ...resume, mode, theme: { ...resume.theme, template: lookForAudience(mode) } });
}

// Another audience. A resume still on its audience's own template moves to the new audience's;
// one the person gave another template, or one on "auto", keeps what it has.
export function withAudience(resume, mode) {
  const own = resume.theme.template === lookForAudience(resume.mode);
  const theme = own ? { ...resume.theme, template: lookForAudience(mode) } : resume.theme;
  return restyle({ ...resume, mode, theme });
}
