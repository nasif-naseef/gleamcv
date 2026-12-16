// Printed templates: how the page looks, separate from the audience mode.
// A mode decides what comes first and what the editor suggests; a template
// decides the layout and the look. Any template works with any mode, and each
// mode recommends a few (its first is what "auto" prints). Switching either
// never touches the content.
//
// The first three are the original looks, one per mode; each stays its mode's
// default, so a resume saved before templates existed prints exactly as before.
// The rest were dealt by Impeccable's concept seed and picked by the owner
// (docs/plans/2026-12-15-templates.md). The last five follow openly licensed
// designs, redrawn in our own CSS and credited in docs/templates-credits.md.
// New templates join this list only once they are designed and checked on
// printed PDFs.

// Each template has its own look (`style`): a palette from DEFAULT_PALETTE (by
// index), a font and any page options that differ from the base look; styles.js
// fills in the rest. The original three keep the base look, so "auto" prints as
// it always has. A person's changes are kept per template, over this look.

import { WORLDS } from "./worlds";
import { LOOKS } from "../looks";

// In a two-column template, these sections go in the narrow side column.
const SIDE = ["skills", "education", "certificates", "achievements", "languages", "interests", "references"];

export const TEMPLATES = {
  card: {
    id: "card",
    label: "Soft card",
    summary: "A tinted header card, round markers and chips. Friendly for a short first resume.",
    layout: "single",
  },
  rail: {
    id: "rail",
    label: "Label rail",
    summary: "One quiet column with section labels in a narrow left rail and hairlines between sections.",
    layout: "single",
  },
  columns: {
    id: "columns",
    label: "Two columns",
    summary: "Main work on the left, skills and education in a narrow right column.",
    layout: "two-column",
    side: SIDE,
  },
  timetable: {
    id: "timetable",
    label: "Timetable",
    summary: "Dates in a bold column on the left, with a line joining each job like stops on a route.",
    layout: "single",
    style: { palette: 7, fontFamily: "IBM Plex Sans" },
  },
  label: {
    id: "label",
    label: "Wall label",
    summary: "Each job set like the label beside a painting: wide margins, calm and roomy.",
    layout: "single",
    style: { palette: 2, fontFamily: "Source Serif 4 Variable", spacing: "compact" },
  },
  steno: {
    id: "steno",
    label: "Steno pad",
    summary: "Short notes in a narrow left column, the full story of each job on the right.",
    layout: "two-column",
    side: SIDE,
    style: { palette: 5, fontFamily: "IBM Plex Sans" },
  },
  classic: {
    id: "classic",
    label: "Classic",
    summary: "The standard resume: name centred in capitals, ruled headings, dates on the right.",
    layout: "single",
    style: { palette: 2, fontFamily: "Source Serif 4 Variable" },
  },
  banner: {
    id: "banner",
    label: "Banner",
    summary: "Your name on a band of colour across the top, contacts on a tinted strip under it.",
    layout: "single",
    style: { palette: 4 },
  },
  ledger: {
    id: "ledger",
    label: "Ledger",
    summary: "Contacts in ruled cells and each section under a solid title bar. Orderly and dense.",
    layout: "single",
    style: { palette: 6, fontFamily: "IBM Plex Sans", spacing: "compact" },
  },
  boxed: {
    id: "boxed",
    label: "Boxed",
    summary: "Each section in a thin outlined box with its name set into the top edge.",
    layout: "single",
    style: { palette: 3 },
  },
  accent: {
    id: "accent",
    label: "Accent",
    summary: "A centred name with the surname in bold, headings that run into a rule, dates in colour.",
    layout: "single",
    style: { palette: 8 },
  },
  sidebar: {
    id: "sidebar",
    label: "Sidebar",
    summary: "Skills and education in a tinted panel on the left, your experience on the right.",
    layout: "two-column",
    side: SIDE,
    style: { palette: 1 },
  },
};

// The twelve layouts above, then the worlds (worlds.js): named looks, each on
// one of the layouts (`base`) with its own colours and fonts. A layout's base
// is itself, so `base` always names the CSS that draws the page.
//
// These twelve layouts and their worlds are the LEGACY templates: they keep
// their ids, their CSS and their exact print output, so every saved resume,
// share link and backup that names one prints as it always did. They are left
// out of the gallery (GALLERY_IDS); a resume that uses one keeps it.
//
// The new templates (looks/) come after them. A new template is a record of
// parts (looks/record.js), drawn by looks/parts.css instead of a layout's CSS;
// its own id is its `base`, and `look` holds the record. They are the gallery.
export const LAYOUT_IDS = Object.keys(TEMPLATES);
for (const id of LAYOUT_IDS) TEMPLATES[id].base = id;
for (const w of WORLDS) {
  const { layout, side } = TEMPLATES[w.base];
  TEMPLATES[w.id] = { ...w, layout, ...(side ? { side } : {}) };
}
export const LEGACY_IDS = Object.keys(TEMPLATES);
for (const id of LEGACY_IDS) TEMPLATES[id].legacy = true;

for (const look of LOOKS) {
  if (TEMPLATES[look.id]) throw new Error(`Template id "${look.id}" is already taken.`);
  const [primary, secondary] = look.colours[0];
  TEMPLATES[look.id] = {
    id: look.id,
    label: look.name,
    name: look.name,
    tier: look.tier,
    fits: look.fits,
    summary: look.summary,
    layout: look.layout,
    ...(look.side ? { side: look.side } : {}),
    base: look.id,
    legacy: false,
    look,
    // The look it starts with: its first colours and first font pairing.
    style: { primary, secondary, fontFamily: look.pairs[0][1], size: "medium", spacing: look.spacing, margins: look.margins },
  };
}

export const TEMPLATE_IDS = Object.keys(TEMPLATES);
// What the gallery offers: the new templates, in their order.
export const GALLERY_IDS = LOOKS.map((l) => l.id);
export const isLegacy = (id) => TEMPLATES[id]?.legacy === true;

// The new template a brand-new resume starts with, by audience (the Start
// screen's three answers). "auto" on a resume saved earlier does NOT use
// these: it means what it always meant (MODE_TEMPLATES below).
export const AUDIENCE_LOOKS = { student: "band", professional: "quiet", developer: "margin" };
export const lookForAudience = (mode) => AUDIENCE_LOOKS[mode] ?? AUDIENCE_LOOKS.professional;

// A few legacy templates picked for each audience mode; the first is what
// "auto" prints, as it always has.
export const MODE_TEMPLATES = {
  student: ["card", "timetable", "boxed", "banner", "classic", "rail"],
  professional: ["rail", "classic", "accent", "label", "ledger", "timetable", "steno"],
  developer: ["columns", "steno", "sidebar", "banner", "timetable", "rail"],
};

const FALLBACK_MODE = "professional";

// The template a resume prints with: the one chosen, or its mode's default.
export function getTemplate(resume) {
  const chosen = resume?.theme?.template;
  if (chosen && chosen !== "auto" && TEMPLATES[chosen]) return TEMPLATES[chosen];
  const recommended = MODE_TEMPLATES[resume?.mode] ?? MODE_TEMPLATES[FALLBACK_MODE];
  return TEMPLATES[recommended[0]];
}

// Whether a section goes in the template's side column.
export const inSideColumn = (template, id) => template.layout === "two-column" && template.side.includes(id);
