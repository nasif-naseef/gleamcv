// Style ideas: a seed deals a hand of looks, the way a designer deals concept
// cards. Every card is a whole look (a world or a layout's own look, from
// templates.js), never a random mix, so each one already reads as one thing.
//
// A hand has five cards:
//   dealt       the look the seed rolls, from anywhere in the catalogue
//   pick        Shortlist's own choice for this resume, with its honest risk
//   challenger  two looks that argue with the dealt one (other layout, other type)
//   usual       the standing exit: the plain resume most people send
// A re-roll deals a new hand that repeats no card already shown (the usual
// stays). It can be plain, safer or bolder, and a steer in plain words
// ("warmer, serif, fits on one page") leans it. After two re-rolls the hand
// asks what is missing. A card can be taken with a change ("but darker").
// The same seed, round, register and steer always deal the same hand, in the
// editor and for an AI assistant (the engine's deal_styles tool).
import { SERIF_FONTS } from "./model";
import { MODE_TEMPLATES, TEMPLATES, TEMPLATE_IDS } from "./templates";
import { MINIMUM, legible, parseColor, worstContrastOnWhite } from "./contrast";
import { restyle, templateStyle } from "./styles";

export const REGISTERS = [
  { id: "plain", label: "Deal again" },
  { id: "safer", label: "Safer" },
  { id: "bolder", label: "Bolder" },
];
const REGISTER_IDS = REGISTERS.map((r) => r.id);

// The standing exit: the look nearly every resume already has.
export const USUAL = "classic";
// Re-rolls after which the hand asks what is missing.
export const ASK_AFTER = 2;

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

const pick = (rand, list) => list[Math.floor(rand() * list.length)];
function weighted(rand, entries) {
  const live = entries.filter(([, w]) => w > 0);
  const total = live.reduce((sum, [, w]) => sum + w, 0);
  if (!total) return undefined;
  let r = rand() * total;
  for (const [value, w] of live) if ((r -= w) < 0) return value;
  return live.at(-1)[0];
}

// ---- colour ----

function hexHsl(value) {
  const rgb = parseColor(value);
  if (!rgb) return { h: 0, s: 0, l: 0 };
  const [r, g, b] = rgb.map((c) => c / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? ((g - b) / d + (g < b ? 6 : 0)) * 60 : max === g ? ((b - r) / d + 2) * 60 : ((r - g) / d + 4) * 60;
  return { h, s, l };
}

function hslHex({ h, s, l }) {
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return `#${[f(0), f(8), f(4)].map((x) => Math.round(Math.min(1, Math.max(0, x)) * 255).toString(16).padStart(2, "0")).join("")}`;
}

// Darkens until the colour passes for every reader, colour-blind readers too.
function safe(value, min) {
  let out = legible(value, min);
  for (let i = 0; i < 25 && worstContrastOnWhite(out) < min; i++) {
    const { h, s, l } = hexHsl(out);
    out = hslHex({ h, s, l: Math.max(0, l - 0.03) });
  }
  return out;
}

const hueGap = (a, b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));

// Named colours a steer or a change can ask for, by hue (or by lightness).
const COLOURS = {
  red: 0, crimson: 350, orange: 25, rust: 20, amber: 40, gold: 45, yellow: 50, mustard: 48, olive: 70,
  green: 125, forest: 130, sage: 110, teal: 178, turquoise: 175, blue: 215, navy: 220, indigo: 240,
  purple: 275, violet: 270, plum: 300, pink: 335, rose: 345, brown: 25, coffee: 28,
};
const NEUTRALS = ["black", "grey", "gray", "mono", "monochrome", "charcoal"];

// ---- what a look is like ----

const BOLD_LAYOUTS = ["banner", "accent", "sidebar", "boxed", "ledger"];
const QUIET_LAYOUTS = ["classic", "label", "rail", "timetable", "steno"];

function traits(id) {
  const t = TEMPLATES[id];
  const style = templateStyle(id);
  const accent = hexHsl(style.secondary);
  const ink = hexHsl(style.primary);
  const fonts = [style.fontFamily, t.head].filter(Boolean);
  const serif = fonts.some((f) => SERIF_FONTS.includes(f));
  const warmth = accent.s < 0.15 ? "neutral" : accent.h < 75 || accent.h >= 320 ? "warm" : accent.h >= 150 && accent.h < 290 ? "cool" : "neutral";
  const loud = (BOLD_LAYOUTS.includes(t.base) ? 1 : 0) + (accent.s > 0.6 ? 1 : 0) + (style.size === "large" ? 0.5 : 0);
  return {
    id,
    base: t.base,
    columns: t.layout === "two-column" ? 2 : 1,
    serif,
    warmth,
    hue: accent.h,
    sat: accent.s,
    dark: ink.l < 0.2,
    loud,
    dense: style.spacing === "compact" || style.size === "small",
    airy: style.spacing === "relaxed" || style.margins === "wide",
    style,
    text: `${t.label} ${t.summary} ${TEMPLATES[t.base].label}`.toLowerCase(),
  };
}

let CATALOGUE;
const catalogue = () => (CATALOGUE ??= TEMPLATE_IDS.map(traits));

// ---- reading a steer ----

// A steer is plain words, like "warmer, serif, fits on one page" or "navy".
// Returns what it asks for, and the words it couldn't use.
const STEER_WORDS = [
  [/\b(warm|warmer)\b/, { warmth: "warm" }],
  [/\b(cool|cooler|cold|colder)\b/, { warmth: "cool" }],
  [/\b(serif|serifs|bookish|literary|traditional)\b/, { serif: true }],
  [/\b(sans|sans-serif|modern|clean)\b/, { serif: false }],
  [/\b(one|single)[ -]?col(umn)?s?\b/, { columns: 1 }],
  [/\b(two|2|double)[ -]?col(umn)?s?\b|\bside ?(bar|panel)\b/, { columns: 2 }],
  [/\b(one|1|single)[ -]page\b|\bfits?\b|\bdenser?\b|\bcompact\b|\btight(er)?\b|\bshort(er)?\b/, { dense: true }],
  [/\b(airy|airier|roomy|roomier|spacious|lighter spacing)\b/, { airy: true }],
  [/\b(quiet|quieter|calm|calmer|subtle|plain|plainer|minimal|understated|conservative|formal)\b/, { loud: -1 }],
  [/\b(bold|bolder|loud|louder|bright|brighter|vivid|striking|creative|colourful|colorful)\b/, { loud: 1 }],
  [/\b(dark|darker|deep|deeper)\b/, { dark: true }],
];

export function readSteer(text = "") {
  const words = String(text).toLowerCase().replace(/[^a-z0-9 ,-]/g, " ");
  const want = {};
  let rest = ` ${words} `;
  for (const [re, part] of STEER_WORDS) {
    if (re.test(rest)) {
      Object.assign(want, part);
      rest = rest.replace(new RegExp(re.source, "g"), " ");
    }
  }
  for (const [name, hue] of Object.entries(COLOURS)) {
    if (new RegExp(`\\b${name}\\b`).test(rest)) {
      want.hue = hue;
      rest = rest.replace(new RegExp(`\\b${name}\\b`, "g"), " ");
    }
  }
  if (NEUTRALS.some((n) => new RegExp(`\\b${n}\\b`).test(rest))) {
    want.neutral = true;
    for (const n of NEUTRALS) rest = rest.replace(new RegExp(`\\b${n}\\b`, "g"), " ");
  }
  // Anything else that names a look ("ferry", "newspaper") leans toward it.
  const FILLER = /\b(a|an|the|and|or|but|more|less|with|please|something|look|style|on|in|of|for|very|bit|little|make|it|me|that|this|like|less|not|too)\b/g;
  const left = rest.replace(FILLER, " ").split(/[\s,]+/).filter((w) => w.length > 2);
  const named = left.filter((w) => catalogue().some((c) => c.text.includes(w)));
  if (named.length) want.words = named;
  return { want, unknown: left.filter((w) => !named.includes(w)) };
}

// Hard asks (serif or sans, columns) filter; the rest lean the odds.
function fits(c, want) {
  if (want.serif !== undefined && c.serif !== want.serif) return false;
  if (want.columns && c.columns !== want.columns) return false;
  return true;
}

function lean(c, want, register, mode) {
  let w = 1;
  if ((MODE_TEMPLATES[mode] ?? MODE_TEMPLATES.professional).includes(c.base)) w *= 1.6;
  if (register === "safer") w *= c.loud === 0 ? 3 : c.loud >= 1.5 ? 0.25 : 1;
  if (register === "bolder") w *= c.loud >= 1.5 ? 3 : c.loud === 0 ? 0.3 : 1.4;
  if (want.warmth) w *= c.warmth === want.warmth ? 4 : 0.4;
  if (want.dense) w *= c.dense ? 3 : c.airy ? 0.3 : 1;
  if (want.airy) w *= c.airy ? 3 : c.dense ? 0.3 : 1;
  if (want.loud > 0) w *= c.loud >= 1 ? 3 : 0.5;
  if (want.loud < 0) w *= c.loud === 0 ? 3 : 0.4;
  if (want.dark) w *= c.dark ? 2.5 : 0.6;
  if (want.hue !== undefined) w *= c.sat > 0.15 && hueGap(c.hue, want.hue) < 30 ? 6 : 0.3;
  if (want.neutral) w *= c.sat < 0.2 ? 5 : 0.3;
  if (want.words) w *= want.words.some((word) => c.text.includes(word)) ? 60 : 0.2;
  return w;
}

// ---- writing a card ----

const MODE_WORDS = { student: "a student", professional: "an experienced", developer: "a developer" };

// One honest risk for the card: what it might cost, said plainly. A risk
// already said on an earlier card of the hand gives way to the next one true.
const RISKS = [
  [(c) => c.columns === 2, "Two columns: a few older applicant systems read the side column after the main one."],
  [(c) => c.style.size === "small", "Small text fits more on the page but is slower to read."],
  [(c) => c.loud >= 1.5, "A lot of colour: good for creative roles, loud for a bank or a law firm."],
  [(c) => [c.style.fontFamily, TEMPLATES[c.id].head].includes("EB Garamond Variable"), "An old-style serif reads as literary, and can look dated in tech."],
  [(c) => c.style.align === "center", "Centred headings look formal and take a little longer to scan."],
  [(c) => c.airy, "Roomy spacing reads easily but runs to a second page sooner."],
  [(c) => c.dense, "Tight spacing fits a lot but leaves the page little air."],
  [(c) => c.loud >= 1, "Strong colour makes it memorable, and not everyone will like it."],
  [(c) => c.serif, "A serif reads as traditional, which suits some fields more than others."],
];
function risk(c, role, mode, said) {
  if (role === "usual") return "Most resumes already look like this, so it won't be remembered.";
  if (role === "pick") return `Shortlist's safest bet for ${MODE_WORDS[mode] ?? "a"} resume, which also means other people pick it.`;
  const true_ = RISKS.filter(([test]) => test(c)).map(([, line]) => line);
  const line = true_.find((l) => !said.has(l)) ?? true_[0] ?? "Prints and reads cleanly; the only risk is whether it suits you.";
  said.add(line);
  return line;
}

// Why a challenger argues with the dealt card, in a few words.
function verdict(c, against) {
  const parts = [];
  if (c.columns !== against.columns) parts.push(c.columns === 2 ? "two columns" : "one column");
  if (c.serif !== against.serif) parts.push(c.serif ? "a serif" : "a sans serif");
  if (c.warmth !== against.warmth && c.warmth !== "neutral") parts.push(`${c.warmth} colours`);
  if ((c.loud >= 1) !== (against.loud >= 1)) parts.push(c.loud >= 1 ? "louder" : "quieter");
  return parts.length ? `Against the dealt look: ${parts.join(", ")}.` : "A different layout for the same mood.";
}

function card(c, role, mode, against, said = new Set()) {
  const t = TEMPLATES[c.id];
  const { primary, secondary, fontFamily, size, spacing, margins, align } = c.style;
  return {
    code: c.id,
    role,
    template: c.id,
    label: role === "usual" ? "The usual" : t.label,
    thesis: role === "usual" ? "A plain ruled resume, like most people send." : t.summary,
    ...(role === "challenger" ? { verdict: verdict(c, against) } : {}),
    risk: risk(c, role, mode, said),
    primary,
    secondary,
    fontFamily,
    size,
    spacing,
    margins,
    align,
  };
}

// ---- the deal ----

// Deals a hand from `seed`. `round` counts re-rolls; `exclude` lists the codes
// already shown; `register` is plain, safer or bolder; `steer` is plain words.
// Returns { seed, round, register, steer, unknown, cards, ask?, exhausted? }.
export function dealStyles({ seed = "", round = 0, register = "plain", steer = "", exclude = [], mode = "professional" } = {}) {
  const reg = REGISTER_IDS.includes(register) ? register : "plain";
  const { want, unknown } = readSteer(steer);
  const rand = random(`${seed}#${round}#${reg}#${String(steer).trim().toLowerCase()}`);
  const shown = new Set(exclude);
  const pool = catalogue().filter((c) => c.id !== USUAL && !shown.has(c.id) && fits(c, want));
  const taken = new Set();
  const free = () => pool.filter((c) => !taken.has(c.id));
  const cards = [];
  const said = new Set();

  // The seed's roll: weighted by the register and the steer, from everything left.
  const dealt = weighted(rand, free().map((c) => [c, lean(c, want, reg, mode)]));
  if (dealt) {
    taken.add(dealt.id);
    cards.push(card(dealt, "dealt", mode, undefined, said));
  }

  // Shortlist's pick: the best fit for this mode and steer, on another layout.
  const scored = free()
    .filter((c) => !dealt || c.base !== dealt.base)
    .map((c) => [c, lean(c, want, reg === "plain" ? "safer" : reg, mode) * (1 + rand() * 0.25)]);
  const best = scored.sort((a, b) => b[1] - a[1])[0]?.[0];
  if (best) {
    taken.add(best.id);
    cards.push(card(best, "pick", mode));
  }

  // Two challengers: other layouts, and unlike the dealt card in type or columns.
  const against = dealt ?? best;
  for (let n = 0; n < 2 && against; n++) {
    const bases = new Set(cards.map((x) => TEMPLATES[x.template].base));
    const other = free().filter((c) => !bases.has(c.base));
    const unlike = other.filter((c) => c.serif !== against.serif || c.columns !== against.columns);
    const from = unlike.length ? unlike : other.length ? other : free();
    const c = weighted(rand, from.map((x) => [x, lean(x, want, reg, mode)]));
    if (!c) break;
    taken.add(c.id);
    cards.push(card(c, "challenger", mode, against, said));
  }

  cards.push(card(catalogue().find((c) => c.id === USUAL), "usual", mode));

  return {
    seed: String(seed),
    round,
    register: reg,
    steer: String(steer),
    unknown,
    cards,
    ...(round >= ASK_AFTER ? { ask: "Not there yet? Say what's missing: the colour, the type, the layout or the spacing." } : {}),
    ...(cards.length < 5 ? { exhausted: true } : {}),
  };
}

// ---- taking a card with a change ----

const CHANGE_WORDS = [
  [/\b(dark|darker|deeper)\b/, "darker"],
  [/\b(light|lighter|paler|softer)\b/, "lighter"],
  [/\b(warm|warmer)\b/, "warmer"],
  [/\b(cool|cooler|colder)\b/, "cooler"],
  [/\b(quiet|quieter|muted|calmer|plainer|subtle)\b/, "quieter"],
  [/\b(bold|bolder|brighter|vivid|louder)\b/, "bolder"],
  [/\bserif\b(?!.*\bsans\b)/, "serif"],
  [/\bsans\b/, "sans"],
  [/\b(one|1|single)[ -]page\b|\bfits?\b|\btight(er)?\b|\bdenser?\b|\bcompact\b/, "denser"],
  [/\b(airy|airier|roomier|more space|spacious)\b/, "airier"],
  [/\b(bigger|larger)( text)?\b/, "bigger"],
  [/\b(smaller)( text)?\b/, "smaller"],
  [/\b(centred|centered|center|centre)\b/, "centred"],
  [/\b(left|left-aligned)\b/, "left"],
];
const CHANGE_LABELS = {
  darker: "darker", lighter: "lighter", warmer: "warmer", cooler: "cooler", quieter: "quieter", bolder: "bolder",
  serif: "in a serif", sans: "in a sans serif", denser: "tighter", airier: "roomier", bigger: "with bigger text",
  smaller: "with smaller text", centred: "centred", left: "left-aligned",
};

// The card, changed as the words ask ("this one but darker, in a serif").
// Colours stay legible for every reader. Returns { card, unknown }.
export function changeCard(base, text = "") {
  const words = String(text).toLowerCase();
  const asks = CHANGE_WORDS.filter(([re]) => re.test(words)).map(([, id]) => id);
  const hueWord = Object.keys(COLOURS).find((n) => new RegExp(`\\b${n}\\b`).test(words));
  const out = { ...base };
  const shift = (key, f) => (out[key] = hslHex(f(hexHsl(out[key]))));
  for (const a of asks) {
    if (a === "darker") ["primary", "secondary"].forEach((k) => shift(k, (c) => ({ ...c, l: c.l * 0.75 })));
    if (a === "lighter") shift("secondary", (c) => ({ ...c, l: Math.min(0.6, c.l * 1.2) }));
    if (a === "warmer") ["primary", "secondary"].forEach((k) => shift(k, (c) => ({ ...c, h: (c.h + (c.h > 180 ? 25 : -25) + 360) % 360 })));
    if (a === "cooler") ["primary", "secondary"].forEach((k) => shift(k, (c) => ({ ...c, h: (c.h + (c.h > 180 ? -25 : 25) + 360) % 360 })));
    if (a === "quieter") ["primary", "secondary"].forEach((k) => shift(k, (c) => ({ ...c, s: c.s * 0.55 })));
    if (a === "bolder") shift("secondary", (c) => ({ ...c, s: Math.min(1, c.s * 1.35 + 0.1) }));
    if (a === "serif" && !SERIF_FONTS.includes(out.fontFamily)) out.fontFamily = "Source Serif 4 Variable";
    if (a === "sans" && SERIF_FONTS.includes(out.fontFamily)) out.fontFamily = "Instrument Sans Variable";
    if (a === "denser") Object.assign(out, { spacing: "compact", margins: "narrow", size: out.size === "large" ? "medium" : out.size });
    if (a === "airier") Object.assign(out, { spacing: "relaxed", margins: "wide" });
    if (a === "bigger") out.size = out.size === "small" ? "medium" : "large";
    if (a === "smaller") out.size = out.size === "large" ? "medium" : "small";
    if (a === "centred") out.align = "center";
    if (a === "left") out.align = "left";
  }
  if (hueWord) shift("secondary", (c) => ({ h: COLOURS[hueWord], s: Math.max(0.45, c.s), l: c.l }));
  if (NEUTRALS.some((n) => words.includes(n))) ["primary", "secondary"].forEach((k) => shift(k, (c) => ({ ...c, s: 0.04 })));
  out.primary = safe(out.primary, MINIMUM.primary);
  out.secondary = safe(out.secondary, MINIMUM.secondary);
  const said = [...asks.map((a) => CHANGE_LABELS[a]), ...(hueWord ? [`in ${hueWord}`] : [])];
  if (said.length) {
    out.code = `${base.code}~${hash(words).toString(36).slice(-5)}`;
    out.change = said.join(", ");
    out.label = `${base.label}, ${said.join(", ")}`;
  }
  const known = new RegExp(`${CHANGE_WORDS.map(([re]) => re.source).join("|")}|\\b(${[...Object.keys(COLOURS), ...NEUTRALS].join("|")})\\b`, "g");
  const unknown = words.replace(known, " ").replace(/\b(this|that|one|but|and|a|an|the|bit|little|more|make|it|please|with|in|text|colours?|colors?)\b/g, " ").split(/[\s,]+/).filter((w) => w.length > 2);
  return { card: out, unknown };
}

const WORDS_A = ["amber", "brisk", "calm", "deep", "early", "fresh", "gentle", "keen", "lucid", "noble", "quiet", "steady"];
const WORDS_B = ["harbour", "meadow", "ledger", "atlas", "comet", "river", "summit", "garden", "lantern", "compass", "orchard", "beacon"];
export const newSeed = (rand = Math.random) => `${pick(rand, WORDS_A)}-${pick(rand, WORDS_B)}-${Math.floor(rand() * 90) + 10}`;

// Puts a card on the resume: its template (with that template's look), then the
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
