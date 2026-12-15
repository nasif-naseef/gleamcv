// Style ideas from a seed: deals a hand of three looks (template, colours,
// font, spacing) the way a designer deals concept cards. The same seed always
// deals the same hand, in the editor and for an agent (the engine's
// deal_styles tool), so a seed can be shared. A re-roll deals a fresh hand
// that repeats no card already shown; nudges steer it (quieter, denser,
// cooler, serif...). Everything dealt prints well: a known template and font,
// and colours that pass contrast on the white page.
import { FONT_OPTIONS } from "./model";
import { MODE_TEMPLATES, TEMPLATES, TEMPLATE_IDS } from "./templates";
import { MINIMUM, legible } from "./contrast";
import { restyle, templateStyle } from "./styles";

export const NUDGES = [
  { id: "quieter", label: "Quieter", opposite: "bolder" },
  { id: "bolder", label: "Bolder", opposite: "quieter" },
  { id: "denser", label: "Denser", opposite: "airier" },
  { id: "airier", label: "Airier", opposite: "denser" },
  { id: "warmer", label: "Warmer", opposite: "cooler" },
  { id: "cooler", label: "Cooler", opposite: "warmer" },
  { id: "serif", label: "Serif", opposite: "sans" },
  { id: "sans", label: "Sans", opposite: "serif" },
  { id: "one-column", label: "One column", opposite: "two-column" },
  { id: "two-column", label: "Two columns", opposite: "one-column" },
];
const NUDGE = Object.fromEntries(NUDGES.map((n) => [n.id, n]));

// Known nudges, later ones winning over their opposites.
function cleanNudges(list = []) {
  const kept = [];
  for (const id of list) {
    if (!NUDGE[id] || kept.includes(id)) continue;
    const at = kept.indexOf(NUDGE[id].opposite);
    if (at !== -1) kept.splice(at, 1);
    kept.push(id);
  }
  return kept;
}

// ---- a small seeded random source (FNV-1a hash into mulberry32) ----

function hash(text) {
  let h = 0x811c9dc5;
  for (const ch of String(text)) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

function random(seed) {
  let a = hash(seed);
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const between = (rand, lo, hi) => lo + rand() * (hi - lo);
const pick = (rand, list) => list[Math.floor(rand() * list.length)];
function weighted(rand, entries) {
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  let r = rand() * total;
  for (const [value, w] of entries) if ((r -= w) < 0) return value;
  return entries.at(-1)[0];
}

// ---- colour ----

function hslHex(h, s, l) {
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return `#${[f(0), f(8), f(4)].map((x) => Math.round(x * 255).toString(16).padStart(2, "0")).join("")}`;
}

const HUE_NAMES = [
  [15, "Brick"], [40, "Rust"], [65, "Ochre"], [100, "Olive"], [150, "Fern"], [185, "Lagoon"],
  [215, "Harbour"], [245, "Ink"], [285, "Iris"], [320, "Plum"], [345, "Rose"], [360, "Brick"],
];
const hueName = (h) => HUE_NAMES.find(([max]) => h < max)[1];

// Warm accents sit around red to yellow, cool ones around teal to violet,
// kept inside the edges so darkening for contrast can't tip them over.
const HUE_RANGES = { warmer: [[340, 360], [0, 60]], cooler: [[160, 270]] };
function accentHue(rand, nudges) {
  const ranges = HUE_RANGES[nudges.find((n) => HUE_RANGES[n])];
  if (!ranges) return between(rand, 0, 360);
  const [lo, hi] = pick(rand, ranges);
  return between(rand, lo, hi);
}

// The heading colour relates to the accent: same hue, a neighbour, or across
// the wheel. A warm or cool nudge keeps it close, so the whole look leans that way.
const SCHEMES = [
  ["same hue", 0],
  ["neighbouring hues", 30],
  ["neighbouring hues", -30],
  ["contrasting hues", 180],
  ["split hues", 150],
];

function colours(rand, nudges) {
  const accent = accentHue(rand, nudges);
  const schemes = nudges.includes("warmer") || nudges.includes("cooler") ? SCHEMES.slice(0, 3) : SCHEMES;
  const [scheme, offset] = pick(rand, schemes);
  const sat = nudges.includes("quieter") ? between(rand, 0.22, 0.42) : nudges.includes("bolder") ? between(rand, 0.62, 0.88) : between(rand, 0.35, 0.7);
  const head = (accent + offset + 360) % 360;
  const primary = legible(hslHex(head, sat * 0.75, between(rand, 0.16, 0.3)), MINIMUM.primary);
  const secondary = legible(hslHex(accent, sat, between(rand, 0.36, 0.5)), MINIMUM.secondary);
  return { primary, secondary, accent, scheme };
}

// ---- the rest of the look ----

const SERIFS = ["Source Serif 4 Variable", "Georgia"];
function font(rand, nudges) {
  const fonts = FONT_OPTIONS.map((f) => f.value).filter((f) =>
    nudges.includes("serif") ? SERIFS.includes(f) : nudges.includes("sans") ? !SERIFS.includes(f) : true
  );
  return weighted(rand, fonts.map((f) => [f, f === "Arial" ? 0.5 : 1]));
}

const BOLD = ["banner", "accent", "sidebar", "boxed", "ledger"];
const QUIET = ["classic", "label", "rail", "timetable", "steno"];
function templatePool(nudges, mode) {
  const recommended = MODE_TEMPLATES[mode] ?? MODE_TEMPLATES.professional;
  return TEMPLATE_IDS.filter((id) => {
    const layout = TEMPLATES[id].layout;
    if (nudges.includes("two-column")) return layout === "two-column";
    if (nudges.includes("one-column")) return layout === "single";
    return true;
  }).map((id) => {
    let w = recommended.includes(id) ? 3 : 1;
    if (nudges.includes("bolder") && BOLD.includes(id)) w += 3;
    if (nudges.includes("quieter") && QUIET.includes(id)) w += 3;
    return [id, w];
  });
}

// Text size, spacing and margins. With no density nudge, a template whose own
// look sets its spacing (label, ledger) keeps it, so its pages still fit.
function page(rand, nudges, template) {
  if (nudges.includes("denser")) return { size: pick(rand, ["small", "medium"]), spacing: "compact", margins: "narrow" };
  if (nudges.includes("airier")) return { size: pick(rand, ["medium", "large"]), spacing: "relaxed", margins: pick(rand, ["normal", "wide"]) };
  const own = templateStyle(template).spacing;
  const spacing = weighted(rand, [["normal", 3], ["compact", 1], ["relaxed", 1]]);
  return {
    size: weighted(rand, [["medium", 3], ["small", 1], ["large", 1]]),
    spacing: own === "normal" ? spacing : own,
    margins: weighted(rand, [["normal", 3], ["narrow", 1], ["wide", 1]]),
  };
}

const FONT_WORDS = Object.fromEntries(FONT_OPTIONS.map((f) => [f.value, f.label]));
const SPACING_WORDS = { compact: "tight lines", normal: "even lines", relaxed: "airy lines" };

// A card's code names its template and colours, so a re-roll can avoid it.
const codeOf = (template, primary, secondary) => hash(`${template}|${primary}|${secondary}`).toString(36).padStart(6, "0").slice(-6);

// Deals `count` cards from the seed. `round` is the re-roll count; `exclude`
// lists codes already shown. Returns { seed, round, nudges, cards }.
export function dealStyles({ seed = "", round = 0, nudges = [], exclude = [], mode = "professional", count = 3 } = {}) {
  const steer = cleanNudges(nudges);
  const rand = random(`${seed}#${round}#${steer.join(",")}`);
  const pool = templatePool(steer, mode);
  const cards = [];
  const used = new Set(exclude);
  for (let tries = 0; cards.length < count && tries < 200; tries++) {
    const left = pool.filter(([id]) => !cards.some((c) => c.template === id));
    const template = weighted(rand, left.length ? left : pool);
    const { primary, secondary, accent, scheme } = colours(rand, steer);
    const code = codeOf(template, primary, secondary);
    if (used.has(code)) continue;
    used.add(code);
    const fontFamily = font(rand, steer);
    const look = page(rand, steer, template);
    const align = template === "classic" || rand() < 0.2 ? "center" : "left";
    cards.push({
      code,
      label: `${hueName(accent)} ${TEMPLATES[template].label}`,
      thesis: `${TEMPLATES[template].label} in ${hueName(accent).toLowerCase()} ${scheme}, ${FONT_WORDS[fontFamily]}, ${SPACING_WORDS[look.spacing]}.`,
      template,
      primary,
      secondary,
      fontFamily,
      ...look,
      align,
    });
  }
  return { seed: String(seed), round, nudges: steer, cards };
}

const WORDS_A = ["amber", "brisk", "calm", "deep", "early", "fresh", "gentle", "keen", "lucid", "noble", "quiet", "steady"];
const WORDS_B = ["harbour", "meadow", "ledger", "atlas", "comet", "river", "summit", "garden", "lantern", "compass", "orchard", "beacon"];
export const newSeed = (rand = Math.random) => `${pick(rand, WORDS_A)}-${pick(rand, WORDS_B)}-${Math.floor(rand() * 90) + 10}`;

// Puts a card on the resume: its template (with that template's look), then the
// card's colours, font and spacing as the person's changes to that template.
export function applyCard(resume, card) {
  if (!TEMPLATES[card?.template]) return resume;
  const moved = restyle({ ...resume, theme: { ...resume.theme, template: card.template } });
  const { primary, secondary, fontFamily, size, spacing, margins, align } = card;
  return { ...moved, theme: { ...moved.theme, primary, secondary, fontFamily, size, spacing, margins, align, activeIndex: -1 } };
}
