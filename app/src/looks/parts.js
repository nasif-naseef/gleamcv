// The parts a template is made of. Each part is a block of CSS in parts/*.css,
// switched on by a data-* attribute on the page root: data-head="band",
// data-body="rail", data-section="lined", data-entry="route", data-tags="dots",
// data-bullet="dash". A template (a record, see record.js) picks one of each.
// This file lists them, says in a sentence what each looks like, and which
// combinations do not work (a wide entry layout in a narrow column).
// `npm run looks:parts` draws every part on one resume; README.md has the rest.

export const PARTS = {
  head: {
    plain: "The name large and left, the role in colour, the summary, contacts in a row.",
    centred: "A light serif-like name on the centre line, the summary and contacts centred.",
    band: "A block of the primary colour across the top, with name, role and contacts reversed out of it.",
    headline: "A huge condensed name, a thick rule of the accent above small, exact contacts.",
    split: "Name and summary on the left, contacts stacked at the right behind a hairline.",
    "photo-start": "A round portrait before the name, a hairline under the role.",
    tint: "The head on a pale card of the colour, contacts as its last line.",
    "name-rail": "Name, role and contacts in a left column, the summary set larger beside them.",
    "lead-line": "Name left and role right on one baseline, a rule, contacts spread across.",
    compact: "A small name with its role on one line, contacts divided by hairlines, one rule under.",
    aligned: "The head sits on the content column, in line with the entries below.",
    underbar: "Name and role over a short thick bar of the accent.",
    rules: "A double rule above and a single rule below the name, like a newspaper nameplate.",
    bar: "A tall bar of the accent down the start of name and role.",
  },
  body: {
    one: "A single column.",
    rail: "Section names in a left rail, the content beside them.",
    "side-end": "A main column and a narrow side column at the end; the head runs across the top.",
    "side-start": "A main column and a narrow side column at the start; the head runs across the top.",
    tint: "The head and main column, and a tinted side column that starts at the top.",
    split: "The head and main column, and a plain side column that starts at the top, a hairline between.",
  },
  section: {
    plain: "Bold coloured type, nothing else.",
    "rule-above": "A hairline across the page above each section name.",
    "rule-under": "The name over a dark hairline that spans the section.",
    lined: "The name centred between two hairlines.",
    "run-in": "The name, then a line that runs out to the edge.",
    caps: "A small label in capitals with modest tracking.",
    bar: "A thick bar of the accent beside the name.",
    tab: "The name reversed out of a solid block of the colour.",
    big: "Large ink type with a small square of the accent.",
    box: "A thin outline round the section, the name sitting on its top edge.",
  },
  entry: {
    stack: "Title with dates at the end of the line, the organisation under it.",
    "dates-start": "Dates in a column of their own at the start, the rest beside them.",
    route: "Dates at the start, and a line with a stop for each entry joining them.",
    inline: "Title, then the organisation after a hairline, then dates; all on one line.",
    "date-under": "Title alone on its line, organisation and dates together under it.",
    outlined: "Each entry in a thin outline of its own.",
    rule: "Entries divided by hairlines, titles a little larger.",
    "compact-row": "Dates, title and organisation on one line, the bullets under the title.",
    "narrow-left": "Title, dates and organisation in a narrow column, the story beside them.",
    indent: "A thin line down the start of each entry, the text set in from it.",
  },
  tags: {
    run: "Words in a row with space between.",
    dots: "Words in a row divided by small dots.",
    tinted: "Small tinted tiles with square corners.",
    outline: "A hairline outline round each word.",
    columns: "A plain grid, three words across (one in a narrow column).",
    list: "One word to a line.",
    ruled: "One to a line with hairlines between, like a table of specifications.",
    mono: "Set in the monospaced face in small tiles.",
  },
  bullet: {
    dash: "A short hairline dash.",
    dot: "A small round dot.",
    square: "A small solid square.",
    chevron: "A thin arrow head pointing the way the line reads.",
    diamond: "A small turned square.",
    plain: "No mark: lines sit flush and are told apart by spacing.",
  },
};

export const PART_KINDS = Object.keys(PARTS);
export const partIds = (kind) => Object.keys(PARTS[kind]);

export const TIERS = ["safe", "middle", "daring"];

// What a template suits: its `fits`. The Look screen filters by these.
export const FITS = {
  "first-job": "A first job or internship",
  "next-job": "The next job, a few years in",
  "long-career": "A long career, several pages",
  tech: "A job in tech",
  creative: "Design, writing, media",
  formal: "Law, finance, government",
  academic: "Research and teaching",
  care: "Health, care and education",
};

export const SIDE_SECTIONS = ["skills", "education", "certificates", "achievements", "languages", "interests", "references"];

const BODIES_WITH_SIDE = ["side-end", "side-start", "tint", "split"];
export const hasSide = (body) => BODIES_WITH_SIDE.includes(body);
// Bodies where the head moves inside the main column (ResumePreview).
export const headInMain = (body) => body === "tint" || body === "split";

// Heads that colour the very top of the first page, to the paper's edge. Chrome never paints into a page's
// margin, so the first page of such a template has no top margin (the page's own padding stands in for
// it, resumestyling.css and parts/heads.css), and the other pages keep theirs.
const BLEED_HEADS = ["band"];
export const pageRule = (look) => (BLEED_HEADS.includes(look.head) ? "@page :first { margin-block-start: 0; }" : "");

// Combinations that do not work, as [what, why, test]. Template records are
// checked against these (record.js `lookProblems`).
const NARROW_HEADS = ["plain", "bar", "underbar", "rules", "compact", "photo-start", "lead-line", "centred"];
const WIDE_ENTRIES = ["dates-start", "route", "compact-row", "narrow-left"];
export const INCOMPATIBLE = [
  ["head", "the head sits inside the main column, so it must fit a narrow one", (l) => headInMain(l.body) && !NARROW_HEADS.includes(l.head)],
  ["section", "a rule or box would only span the narrow rail", (l) => l.body === "rail" && ["lined", "run-in", "rule-under", "box", "tab"].includes(l.section)],
  ["entry", "this layout needs the width of a full page column", (l) => (l.body === "rail" || hasSide(l.body)) && WIDE_ENTRIES.includes(l.entry)],
  ["entry", "a second column in the entry needs the full width", (l) => hasSide(l.body) && l.entry === "inline"],
  ["head", "this head spans the page and fights the rail", (l) => l.head === "aligned" && l.body === "rail"],
];
