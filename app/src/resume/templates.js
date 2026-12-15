// Printed templates: how the page looks, separate from the audience mode.
// A mode decides what comes first and what the editor suggests; a template
// decides the layout and the look. Any template works with any mode, and each
// mode recommends a few (its first is what "auto" prints). Switching either
// never touches the content.
//
// These are the original looks, one per mode; each stays its mode's default, so
// a resume saved before templates existed prints exactly as before. New
// templates join this list once they are designed and chosen.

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
};

export const TEMPLATE_IDS = Object.keys(TEMPLATES);

// A few templates picked for each audience mode; the first is the default.
export const MODE_TEMPLATES = {
  student: ["card", "rail", "columns"],
  professional: ["rail", "card", "columns"],
  developer: ["columns", "rail", "card"],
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
