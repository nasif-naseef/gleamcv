// What the Look screen offers, as plain functions (no React): the templates in
// order, the filters, the colours and font pairings a template has, and the
// dealing for "Surprise me".
import { LOOKS } from "../../looks";
import { faceOf } from "../../looks/faces";
import { DEFAULT_PALETTE } from "../../resume/model";
import { TEMPLATES, getTemplate } from "../../resume/templates";
import { dealStyles } from "../../resume/deal";
import { templateStyle } from "../../resume/styles";
import { toOklch } from "../tint";
import { parseColor } from "../../resume/contrast";

// What each audience mode wants first (the `fits` of a template, parts.js).
const FOR_MODE = {
  student: ["first-job", "creative"],
  professional: ["next-job", "long-career", "formal", "academic", "care"],
  developer: ["tech", "next-job"],
};

// Heads that make room for a photo (parts/heads.css gives them an `.r-photo` rule).
const PHOTO_HEADS = ["band", "headline", "photo-start", "name-rail", "lead-line", "compact"];

export const FILTERS = [
  { id: "all", label: "All" },
  { id: "foryou", label: "For you" },
  { id: "safe", label: "Safe" },
  { id: "middle", label: "Middle" },
  { id: "daring", label: "Daring" },
  { id: "columns", label: "Two columns" },
  { id: "photo", label: "With a photo" },
];

// One entry of the grid. A template that came before the new ones has no record
// (`look`); it is offered only to a resume that uses it.
function entryOf(template) {
  const look = template.look ?? null;
  return {
    id: template.id,
    name: look?.name ?? template.label,
    summary: template.summary ?? "",
    tier: look?.tier ?? null,
    fits: look?.fits ?? [],
    columns: template.layout === "two-column",
    photo: look ? PHOTO_HEADS.includes(look.head) : true,
    look,
  };
}

const NEW_ENTRIES = LOOKS.map((look) => entryOf(TEMPLATES[look.id]));

// The id of the template the resume prints with now.
export const currentId = (resume) => getTemplate(resume).id;

// The templates to show, the current one first. Old templates appear only when
// the resume uses one (or follows its mode into one).
export function allEntries(resume) {
  const current = currentId(resume);
  const own = NEW_ENTRIES.find((e) => e.id === current);
  if (own) return [own, ...NEW_ENTRIES.filter((e) => e !== own)];
  return [entryOf(TEMPLATES[current]), ...NEW_ENTRIES];
}

const matches = {
  all: () => true,
  foryou: (e, resume) => e.fits.some((f) => (FOR_MODE[resume.mode] ?? FOR_MODE.professional).includes(f)),
  safe: (e) => e.tier === "safe",
  middle: (e) => e.tier === "middle",
  daring: (e) => e.tier === "daring",
  columns: (e) => e.columns,
  photo: (e) => e.photo,
};

// The entries for a filter. The current template stays first, whatever the filter says,
// so what they came with is always in reach.
export function filterEntries(resume, filter) {
  const test = matches[filter] ?? matches.all;
  const entries = allEntries(resume);
  const [current, ...rest] = entries;
  return [current, ...rest.filter((e) => test(e, resume))];
}

const HUES = [
  [40, "Red"], [60, "Orange"], [95, "Gold"], [130, "Olive"], [178, "Green"], [215, "Teal"], [236, "Steel blue"], [262, "Blue"], [290, "Indigo"], [322, "Violet"], [356, "Plum"], [361, "Red"],
];
// A plain name for a colour, for the dots' names and the screen reader.
export function colourName(value) {
  const rgb = parseColor(value);
  if (!rgb) return "Colour";
  const [l, c, h] = toOklch(rgb);
  const name = HUES.find(([to]) => h < to)[1];
  // A near-neutral with a hint of colour keeps the hint in its name, so six charcoals can be told apart.
  if (c < 0.03) return `${c >= 0.015 ? `${name} ` : ""}${l < 0.4 ? "charcoal" : "grey"}`.replace(/^./, (x) => x.toUpperCase());
  return l < 0.35 && c < 0.06 ? `Dark ${name.toLowerCase()}` : name;
}

// The six colours a template has, as [{ value, secondary, name }]. An old template has
// the resume's own palette, which can be longer or shorter.
export function coloursOf(entry, resume) {
  const pairs = entry.look ? entry.look.colours : (resume.theme.palette?.length ? resume.theme.palette : DEFAULT_PALETTE).slice(0, 6);
  const colours = pairs.map(([value, secondary]) => ({ value, secondary, name: colourName(value) }));
  // Colours that share a name are told apart by how dark they are.
  for (const name of new Set(colours.map((c) => c.name))) {
    const same = colours.filter((c) => c.name === name);
    if (same.length < 2) continue;
    const shade = (c) => (parseColor(c.value) ? toOklch(parseColor(c.value))[0] : 0);
    const words = SHADES[same.length] ?? SHADES[6];
    same.sort((a, b) => shade(a) - shade(b)).forEach((c, i) => (c.name = `${words[i]} ${name.toLowerCase()}`));
  }
  return colours;
}
// Darkest first.
const SHADES = {
  2: ["Darker", "Lighter"],
  3: ["Darker", "Medium", "Lighter"],
  4: ["Darkest", "Darker", "Lighter", "Lightest"],
  5: ["Darkest", "Darker", "Medium", "Lighter", "Lightest"],
  6: ["Darkest", "Darker", "Fairly dark", "Fairly light", "Lighter", "Lightest"],
};

// The face as people read it: "Mona Sans", "Source Serif 4".
export const faceLabel = (family) => String(family).replace(/ Variable$/, "");

// The three font pairings of a template: [{ value: the saved body face, label, heading }].
export function pairingsOf(entry) {
  if (entry.look) return entry.look.pairs.map(([heading, body]) => ({ value: body, heading, label: faceLabel(body), kind: faceOf(body)?.kind ?? "sans" }));
  return [];
}

// A small seeded random source, so a day's first idea is the same every time.
function seeded(text) {
  let h = 0x811c9dc5;
  for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0), 0x01000193) >>> 0;
  return () => {
    h = (h + 0x6d2b79f5) >>> 0;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// "Surprise me": an idea dealt for today. The seed is the date, so the first press gives the same
// idea all day and each press after it the next one. Ideas dealt by resume/deal.js come first when
// they use a new template; otherwise the day's seed picks a template of the new set, one of its six
// colours and one of its three font pairings, so every idea is a whole look that was checked.
// Old templates are only dealt to a resume that already uses one.
export function surprise({ resume, round, today = new Date().toISOString().slice(0, 10) }) {
  const here = currentId(resume);
  const keepOld = TEMPLATES[here]?.legacy === true;
  const dealt = dealStyles({ seed: today, round, mode: resume.mode });
  const fromDeal = dealt.cards.find((c) => c.template !== here && c.role !== "usual" && (keepOld || TEMPLATES[c.template]?.legacy === false));
  if (fromDeal) return fromDeal;
  const pool = NEW_ENTRIES.filter((e) => e.id !== here);
  if (!pool.length) return null;
  const rand = seeded(`${today}#${round}#${resume.mode}`);
  const liked = pool.filter((e) => matches.foryou(e, resume));
  const from = liked.length && rand() < 0.7 ? liked : pool;
  const entry = from[Math.floor(rand() * from.length)];
  const [primary, secondary] = entry.look.colours[Math.floor(rand() * entry.look.colours.length)];
  const [, body] = entry.look.pairs[Math.floor(rand() * entry.look.pairs.length)];
  const style = templateStyle(entry.id);
  return { code: entry.id, role: "dealt", template: entry.id, label: entry.name, primary, secondary, fontFamily: body, size: style.size, spacing: style.spacing, margins: style.margins, align: style.align };
}
