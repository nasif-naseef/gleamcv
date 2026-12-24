// The resume data model: shape, defaults, persistence and legacy migration.
// Everything here is pure (apart from the storage argument) so it is easy to test.

import { DEFAULT_MODE, MODES } from "./modes";
import { TEMPLATE_IDS, getTemplate, inSideColumn } from "./templates";
import { STYLE_KEYS, newResume, normalizeStyles, resetStyle, restyle } from "./styles";
import { browserPaper } from "./paper";
import { parseColor } from "./contrast";
import { PAGE_SETTINGS } from "./settings";
import { browserStore } from "./browserStore";

export const STORAGE_KEY = "resume:v2";

const ENTRY_FIELDS = {
  experience: ["postname", "company", "from", "to", "expdesc"],
  education: ["school", "course", "from", "to", "ach"],
  projects: ["name", "link", "tech", "desc"],
  certificates: ["name", "link", "certified", "desc"],
  languages: ["name", "level"],
  volunteering: ["role", "org", "from", "to", "desc"],
  references: ["name", "relation", "email", "phone"],
};

// Fields of an entry in a custom section (one the user names themselves).
const CUSTOM_FIELDS = ["title", "subtitle", "from", "to", "desc"];

export const ENTRY_SECTIONS = Object.keys(ENTRY_FIELDS);
export const TAG_SECTIONS = ["skills", "achievements", "interests"];
export const SECTION_IDS = [...ENTRY_SECTIONS, ...TAG_SECTIONS];

// Everyone gets these. The optional ones join the editor only when added,
// so a first resume isn't a wall of eleven tabs.
export const CORE_SECTIONS = ["experience", "education", "skills", "projects", "certificates", "achievements"];
export const OPTIONAL_SECTIONS = ["languages", "volunteering", "interests", "references"];

export const CUSTOM_PREFIX = "custom-";
export const isCustom = (id) => id.startsWith(CUSTOM_PREFIX);

// The cover letter that goes with this resume. It reuses the resume's name,
// contacts, mode and theme, so only the letter itself is stored here.
export const LETTER_FIELDS = ["date", "recipient", "company", "address", "greeting", "body", "closing"];

const INFO_FIELDS = [
  "photourl", "name", "subtitle", "userdesc",
  "email", "contact", "address", "github", "linkedin", "portfolio",
];

// [primary, accent]. Every accent stays readable (>= 3:1) against the white page,
// because it colours the link icons and heading rules.
export const DEFAULT_PALETTE = [
  ["#34678c", "rgb(242, 100, 100)"],
  ["#2b273f", "#2f9e44"],
  ["#1f1d1a", "#8a7d12"],
  ["#00797a", "#d9730d"],
  ["#4658b2", "#4a8bb0"],
  ["#264653", "#2a9d8f"],
  ["#8f4f16", "#b9772d"],
  ["#003049", "#d62828"],
  ["#8c2f39", "#b23a48"],
];

export const PALETTE_NAMES = [
  "Harbour", "Evergreen", "Ink & olive", "Lagoon", "Periwinkle",
  "Slate teal", "Saddle", "Navy & red", "Claret",
];

export const DEFAULT_FONT = "Instrument Sans Variable";

// The resume fonts on offer: all bundled or installed everywhere, so the PDF
// looks like the preview. `value` is what theme.fontFamily stores.
export const FONT_OPTIONS = [
  { value: "Instrument Sans Variable", label: "Instrument Sans", note: "modern" },
  { value: "IBM Plex Sans", label: "IBM Plex Sans", note: "technical" },
  { value: "Source Serif 4 Variable", label: "Source Serif", note: "classic" },
  { value: "Georgia", label: "Georgia", note: "traditional" },
  { value: "Arial", label: "Arial", note: "plain" },
  { value: "IBM Plex Serif", label: "IBM Plex Serif", note: "technical serif" },
  { value: "Literata Variable", label: "Literata", note: "bookish" },
  { value: "EB Garamond Variable", label: "EB Garamond", note: "old style" },
  { value: "Public Sans Variable", label: "Public Sans", note: "neutral" },
  { value: "Atkinson Hyperlegible", label: "Atkinson Hyperlegible", note: "easy to read" },
  { value: "Libre Franklin Variable", label: "Libre Franklin", note: "newspaper" },
  { value: "Work Sans Variable", label: "Work Sans", note: "friendly" },
  { value: "Archivo Variable", label: "Archivo", note: "sturdy" },
];

// The CSS font-family for a theme font: quoted, since a name like "Source
// Serif 4 Variable" holds a number and is invalid unquoted (the browser would
// drop it and print the fallback), with a generic family after it. On a
// right-to-left page a bundled face with the script's glyphs comes next
// (fonts/rtl.css), so Latin text keeps the chosen font and the rest falls back.
export const SERIF_FONTS = ["Source Serif 4 Variable", "Georgia", "IBM Plex Serif", "Literata Variable", "EB Garamond Variable"];
const SERIF = SERIF_FONTS;
const SCRIPT_FONT = { ar: "Tajawal", fa: "Beiruti", he: "Noto Sans Hebrew Variable" };
export function fontStack(value, lang) {
  const name = String(value ?? "").replace(/["\\\n]/g, "").trim() || DEFAULT_FONT;
  const script = Object.hasOwn(SCRIPT_FONT, lang ?? "") ? `"${SCRIPT_FONT[lang]}", ` : "";
  return `"${name}", ${script}${SERIF.includes(name) ? "serif" : "sans-serif"}`;
}

// Make "github.com/you" a real link instead of one relative to this app.
export function normalizeUrl(value) {
  // Browsers ignore tabs and line breaks inside a URL, so "java\nscript:" is "javascript:".
  const v = value.replace(/[\u0000-\u001f\u007f]/g, "").trim();
  if (!v || /^[a-z][a-z\d+.-]*:/i.test(v)) return v;
  return `https://${v.replace(/^\/+/, "")}`;
}

// An address a link may point to: http(s), mailto and tel only (the printed page and
// every export agree), normalised; null for anything else (javascript:, file:, ms-msdt:, \\host\share).
const SAFE_LINK = /^(https?:|mailto:|tel:)/i;
export function safeUrl(value) {
  const url = normalizeUrl(String(value ?? ""));
  return SAFE_LINK.test(url) ? url : null;
}

const fromKeys = (keys) => Object.fromEntries(keys.map((k) => [k, ""]));

// An experience entry can hold earlier roles at the same company (a
// promotion): `roles`, most recent first, each with these fields. The entry's
// own fields are the latest role. The key exists only when there is a role,
// so single-role entries keep exactly their old shape.
export const ROLE_FIELDS = ["postname", "from", "to", "expdesc"];
export const blankRole = () => fromKeys(ROLE_FIELDS);

export const blankEntry = (section) => fromKeys(isCustom(section) ? CUSTOM_FIELDS : ENTRY_FIELDS[section]);

export const newCustomSection = (id = `${CUSTOM_PREFIX}${Math.random().toString(36).slice(2, 8)}`) => ({
  id,
  title: "",
  entries: [blankEntry(CUSTOM_PREFIX)],
});

// Page options from the Customize group. Each lists its allowed values; the
// first is the default. "auto" means "whatever the audience mode does".
export const PAGE_OPTIONS = {
  // The printed template (templates.js); "auto" follows the audience mode.
  template: ["auto", ...TEMPLATE_IDS],
  // Text size, spacing, margins, header alignment, photo and paper: settings.js, the default first.
  ...Object.fromEntries(["size", "spacing", "margins", "align", "photo"].map((k) => [k, PAGE_SETTINGS[k].values])),
  // The printed page's language (headings and fixed words); see i18n.js.
  language: ["en", "de", "fr", "es", "pt", "nl", "it", "ar", "he", "fa"],
  paper: PAGE_SETTINGS.paper.values,
};

const defaultTheme = () => ({
  ...Object.fromEntries(Object.entries(PAGE_OPTIONS).map(([k, v]) => [k, v[0]])),
  primary: DEFAULT_PALETTE[0][0],
  secondary: DEFAULT_PALETTE[0][1],
  fontFamily: DEFAULT_FONT,
  activeIndex: 0,
  palette: DEFAULT_PALETTE.map((pair) => [...pair]),
  // The template the style above belongs to, and the person's changes to other
  // templates' looks (styles.js). null: the current template, whichever it is.
  styledFor: null,
  styles: {},
});

export function emptyResume(paper) {
  const resume = {
    mode: DEFAULT_MODE,
    info: fromKeys(INFO_FIELDS),
    skills: [],
    achievements: [],
    interests: [],
    theme: { ...defaultTheme(), ...(PAGE_OPTIONS.paper.includes(paper) && { paper }) },
    // Per-resume arrangement. `order: null` follows the audience mode's order;
    // hidden sections keep their content but leave the printed page.
    // `added`: optional sections switched on for this resume.
    // `newPage`: sections that start on a new printed page (see startsNewPage).
    sections: { order: null, hidden: [], added: [], newPage: [] },
    custom: [],
    letter: fromKeys(LETTER_FIELDS),
  };
  // Every entry section starts with one empty entry; users add more as needed.
  for (const section of ENTRY_SECTIONS) resume[section] = [blankEntry(section)];
  return restyle(resume);
}

export const hasText = (obj) =>
  Object.values(obj).some((v) => (typeof v === "string" ? v.trim() !== "" : Array.isArray(v) && v.some((x) => isObject(x) && hasText(x))));

export const isLetterEmpty = (resume) => !hasText(resume.letter);

export function isResumeEmpty(resume) {
  if (hasText(resume.info)) return false;
  if (TAG_SECTIONS.some((s) => resume[s].length > 0)) return false;
  if (resume.custom.some((c) => c.title.trim() || c.entries.some(hasText))) return false;
  return !ENTRY_SECTIONS.some((s) => resume[s].some(hasText));
}

// The entries of any entry section, built-in or custom.
export function entriesOf(resume, section) {
  if (!isCustom(section)) return resume[section];
  return resume.custom.find((c) => c.id === section)?.entries ?? [];
}

// The sections this resume has in its editor: the core ones, the optional
// ones it switched on, then its custom ones.
export function availableSections(resume) {
  const added = resume.sections?.added ?? [];
  return [
    ...CORE_SECTIONS,
    ...OPTIONAL_SECTIONS.filter((id) => added.includes(id)),
    ...(resume.custom ?? []).map((c) => c.id),
  ];
}

// ---- normalisation: make any stored blob safe to render ----

// Most a file can hold. A real resume is far under every one; they stop a file that would
// freeze the page (a share link of 4,000 characters can unpack to 100,000 nodes).
export const LIMITS = {
  entries: 100, // per section
  roles: 30, // per experience entry
  tags: 300, // per skills, achievements or interests list
  custom: 20, // custom sections
  text: 20000, // characters in one field
  tag: 200, // characters in one tag
  palette: 32, // colour pairs
  photo: 2_000_000, // characters of the embedded photo
  // Each line of a description is a list item on the page, so lines need a cap of their own: 20,000
  // characters of "a\n" make 10,000 items in one field. The example resumes and a long real one
  // (a dozen jobs of twenty lines, a sixty-line letter) stay far under both; an A4 page holds about
  // sixty lines, so a field of a hundred cannot fit on two pages anyway. The first lines are kept.
  lines: 100, // per text field
  resumeRoles: 300, // earlier roles in the whole resume (twenty jobs of a few roles each are far under)
  resumeLines: 3000, // line breaks in the whole resume; past that a field keeps its first line
};
const clip = (s, n = LIMITS.text) => (s.length > n ? s.slice(0, n) : s);
const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
// The lines left to hand out while one resume is normalised (set at the start of `normalize`,
// which never awaits, so two resumes cannot mix).
let lineBudget = Infinity;
// The most lines one field keeps. Only a file or link from someone else is capped; what this browser
// stored itself is read back whole, so a real long field is never cut when the editor opens.
let lineMax = Infinity;
let roleBudget = Infinity;
// The first `max` lines of a text, cutting before it is split so a hostile field costs little.
function clipLines(text, max) {
  let at = -1;
  for (let i = 0; i < max; i++) {
    at = text.indexOf("\n", at + 1);
    if (at === -1) return text;
  }
  return text.slice(0, at);
}
const str = (v) => {
  if (typeof v !== "string") return "";
  const text = clip(v);
  if (!text.includes("\n")) return text;
  const kept = clipLines(text, Math.min(lineMax, lineBudget + 1));
  lineBudget = Math.max(0, lineBudget - (kept.split("\n").length - 1));
  return kept;
};

// A file from someone else (a share link, a backup, an agent's file) must not
// make the page fetch from another site, which tells that site who opened it
// and when. A photo is only ever an embedded picture, never an address.
const PICTURE = /^data:image\/(?:png|jpe?g|webp|gif);base64,[a-z\d+/]+={0,2}$/i;
const safePhoto = (value) => (value.length <= LIMITS.photo && PICTURE.test(value) ? value : "");

// A theme colour reaches CSS (custom properties and swatches), where url(...)
// would fetch too, so only colours the app's own parser reads are kept. The
// rest count as unset: the template's own colours show instead.
const isColour = (value) => typeof value === "string" && parseColor(value) !== null;
const COLOUR_KEYS = ["primary", "secondary"];
function goodColours(theme) {
  if (!isObject(theme)) return theme;
  const out = { ...theme };
  for (const k of COLOUR_KEYS) if (!isColour(out[k])) delete out[k];
  if (Array.isArray(out.palette)) out.palette = out.palette.slice(0, LIMITS.palette).filter((p) => Array.isArray(p) && p.length === 2 && p.every(isColour));
  if (isObject(out.styles)) {
    const keep = ([k, v]) => !COLOUR_KEYS.includes(k) || isColour(v);
    out.styles = Object.fromEntries(Object.entries(out.styles).map(([id, style]) => [id, isObject(style) ? Object.fromEntries(Object.entries(style).filter(keep)) : style]));
  }
  return out;
}

function normalizeEntries(section, raw, { dropBlank = false } = {}) {
  // Each section keeps at least one (possibly blank) entry to type into.
  const list = Array.isArray(raw) ? raw.slice(0, LIMITS.entries) : [];
  let entries = list.map((item) => {
    const base = blankEntry(section);
    if (isObject(item)) for (const k of Object.keys(base)) base[k] = str(item[k]);
    if (section === "experience" && isObject(item) && Array.isArray(item.roles)) {
      const roles = item.roles.slice(0, Math.min(LIMITS.roles, roleBudget)).filter(isObject).map((role) => Object.fromEntries(ROLE_FIELDS.map((k) => [k, str(role[k])])));
      roleBudget = Math.max(0, roleBudget - roles.length);
      if (roles.length) base.roles = roles;
    }
    return base;
  });
  // The old format always stored a fixed number of slots, mostly empty.
  if (dropBlank) entries = entries.filter(hasText);
  if (!entries.length) entries.push(blankEntry(section));
  return entries;
}

function normalizeTheme(raw) {
  const theme = defaultTheme();
  if (!isObject(raw)) return theme;
  for (const k of ["primary", "secondary", "fontFamily"]) if (str(raw[k])) theme[k] = raw[k];
  for (const [k, allowed] of Object.entries(PAGE_OPTIONS)) if (allowed.includes(raw[k])) theme[k] = raw[k];
  if (Number.isInteger(raw.activeIndex)) theme.activeIndex = raw.activeIndex;
  if (Array.isArray(raw.palette) && raw.palette.length) {
    const valid = raw.palette.slice(0, LIMITS.palette).filter((p) => Array.isArray(p) && p.length === 2).map((p) => p.map(String));
    if (valid.length) theme.palette = valid;
  }
  if (TEMPLATE_IDS.includes(raw.styledFor)) theme.styledFor = raw.styledFor;
  theme.styles = normalizeStyles(raw.styles);
  return theme;
}

function normalizeCustom(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  return raw.slice(0, LIMITS.custom * 2).filter(isObject).flatMap((item) => {
    if (seen.size >= LIMITS.custom) return [];
    const id = str(item.id);
    if (!isCustom(id) || seen.has(id)) return [];
    seen.add(id);
    return [{ id, title: str(item.title), entries: normalizeEntries(CUSTOM_PREFIX, item.entries) }];
  });
}

// Needs the resume's custom sections, since their ids are valid too.
function normalizeSections(raw, custom) {
  const sections = { order: null, hidden: [], added: [], newPage: [] };
  if (!isObject(raw)) return sections;
  const known = [...SECTION_IDS, ...custom.map((c) => c.id)];
  const knownIds = new Set(known);
  const valid = (list) => [...new Set(Array.isArray(list) ? list.slice(0, 1000) : [])].filter((id) => knownIds.has(id));
  const order = valid(raw.order);
  if (order.length) sections.order = [...order, ...known.filter((id) => !order.includes(id))];
  sections.hidden = valid(raw.hidden);
  sections.added = valid(raw.added).filter((id) => OPTIONAL_SECTIONS.includes(id));
  sections.newPage = valid(raw.newPage);
  return sections;
}

// The order this resume's sections print in: its own order if it has one,
// else the mode's. Sections missing from that order go at the end.
export function sectionOrder(resume, mode) {
  const all = availableSections(resume);
  const order = (resume.sections?.order ?? mode.order).filter((id) => all.includes(id));
  return [...order, ...all.filter((id) => !order.includes(id))];
}

// The same, without the sections the user hid.
export function visibleSections(resume, mode) {
  const hidden = resume.sections?.hidden ?? [];
  return sectionOrder(resume, mode).filter((id) => !hidden.includes(id));
}

// Whether a section starts on a new printed page. Never in a two-column
// layout's side column: a break there would only push the narrow column down
// while the main column runs on, which reads as a gap, not a new page.
export function startsNewPage(resume, id) {
  if (!(resume.sections?.newPage ?? []).includes(id)) return false;
  return !inSideColumn(getTemplate(resume), id);
}

function normalize(raw, { dropBlank = false, own = false } = {}) {
  lineBudget = own ? Infinity : LIMITS.resumeLines;
  lineMax = own ? Infinity : LIMITS.lines;
  roleBudget = own ? Infinity : LIMITS.resumeRoles;
  const resume = emptyResume();
  if (!isObject(raw)) return resume;
  if (typeof raw.mode === "string" && Object.hasOwn(MODES, raw.mode)) resume.mode = raw.mode;
  if (isObject(raw.info)) for (const k of INFO_FIELDS) resume.info[k] = str(raw.info[k]);
  resume.info.photourl = safePhoto(isObject(raw.info) && typeof raw.info.photourl === "string" ? raw.info.photourl : "");
  for (const s of TAG_SECTIONS) {
    resume[s] = Array.isArray(raw[s]) ? raw[s].slice(0, LIMITS.tags * 2).filter((t) => typeof t === "string" && t).slice(0, LIMITS.tags).map((t) => clip(t, LIMITS.tag)) : [];
  }
  for (const s of ENTRY_SECTIONS) {
    if (s in raw) resume[s] = normalizeEntries(s, raw[s], { dropBlank });
  }
  const given = goodColours(raw.theme);
  resume.theme = normalizeTheme(given);
  if (isObject(raw.letter)) for (const k of LETTER_FIELDS) resume.letter[k] = str(raw.letter[k]);
  resume.custom = normalizeCustom(raw.custom);
  resume.sections = normalizeSections(raw.sections, resume.custom);
  // An optional section with content (from a backup, say) is always in the editor.
  for (const id of OPTIONAL_SECTIONS) {
    const used = TAG_SECTIONS.includes(id) ? resume[id].length > 0 : resume[id].some(hasText);
    if (used && !resume.sections.added.includes(id)) resume.sections.added.push(id);
  }
  // A file with no style of its own (a new one an agent wrote, say) wears its
  // template's look. One saved before template styles keeps its look; one whose
  // template was changed outside the editor puts on the new template's look.
  const theme = isObject(given) ? given : {};
  if (!theme.styledFor && !STYLE_KEYS.some((k) => k in theme)) return resetStyle(restyle(resume));
  return restyle(resume);
}

// ---- legacy format (one localStorage key per field, before v2) ----

export const LEGACY_KEYS = [
  ...INFO_FIELDS, "skills", "list", "edu", "exp", "project", "certificate",
  "themes", "theme_primary", "theme_secondary", "activeColor",
];

function parseJSON(text) {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

export function migrateLegacyStorage(storage) {
  if (!LEGACY_KEYS.some((k) => storage.getItem(k) !== null)) return null;
  const get = (k) => storage.getItem(k);
  const json = (k) => (get(k) === null ? undefined : parseJSON(get(k)));
  const edu = json("edu");

  return normalize(
    {
      info: Object.fromEntries(INFO_FIELDS.map((k) => [k, get(k)])),
      skills: json("skills"),
      achievements: json("list"),
      experience: json("exp"),
      education: isObject(edu) ? Object.values(edu) : undefined,
      projects: json("project"),
      certificates: json("certificate"),
      theme: {
        primary: get("theme_primary"),
        secondary: get("theme_secondary"),
        activeIndex: Number.parseInt(get("activeColor"), 10),
        palette: json("themes"),
      },
    },
    { dropBlank: true }
  );
}

// ---- persistence ----

// Each resume has its own key (see library.js). The first one keeps the
// original key, so it is also the one the legacy format migrates into.

// Make any parsed blob (a stored resume, an imported backup) safe to use.
export const normalizeResume = (raw) => normalize(raw);

export function loadResume(storage = window.localStorage, key = STORAGE_KEY) {
  return readResume(storage, key).resume;
}

// The resume under `key` and the version it was read at (browserStore.js: the saved text, or null when
// nothing is saved there), for the editor to save it back only over that same copy.
export function readResume(storage = window.localStorage, key = STORAGE_KEY) {
  const saved = browserStore(storage).load(key);
  const parsed = saved?.value;
  if (parsed !== undefined) return { resume: normalize(parsed, { own: true }), version: saved.version };
  const resume = (key === STORAGE_KEY && migrateLegacyStorage(storage)) || newResume(browserPaper());
  return { resume, version: saved ? saved.version : null };
}

// Returns false instead of throwing when storage is full or unavailable,
// so a failed save never takes the editor down with it.
export function saveResume(resume, storage = window.localStorage, key = STORAGE_KEY) {
  return browserStore(storage).save(key, resume).ok;
}

export function clearResume(storage = window.localStorage, key = STORAGE_KEY) {
  storage.removeItem(key);
  if (key === STORAGE_KEY) for (const k of LEGACY_KEYS) storage.removeItem(k);
}
