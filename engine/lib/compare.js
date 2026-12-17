// Compares two versions of a resume's content, deterministically, so an agent
// can prove it didn't lose or invent anything:
//   - importing an old CV (source: the PDF or text; target: the new resume.json)
//   - tailoring (source: the master resume.json; target: the tailored copy)
// It reports source lines the target doesn't cover (it says how many lines it
// judged out of how many there were, and how many short ones had to match whole), and numbers and names the
// target has that the source doesn't. It can't judge meaning: a reworded line
// may show as missing, and a flag is something to check, not proof of a fault.
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { readResumeFile, parseResumeText } from "./resume-file.js";
import { extractText } from "./text.js";
import { expectedContent, flat } from "./ats.js";
import { LANGUAGES, strings, stripInline } from "../dist/model.js";

// The page's own words in every page language (headings, "Present", "Issued
// by"): a printed PDF has them, a resume file doesn't, and they aren't facts.
const PAGE_WORDS = new Set(
  Object.keys(LANGUAGES).flatMap((lang) =>
    Object.values(strings(lang))
      .flatMap((v) => (v && typeof v === "object" ? Object.values(v) : [v]))
      .filter((v) => typeof v === "string")
      .flatMap((v) => flat(v).split(/[^\p{L}\p{N}]+/u))
  )
);

const INFO = ["name", "subtitle", "userdesc", "email", "contact", "address", "github", "linkedin", "portfolio"];
const MIN_WORDS = 3; // lines of at least this many content words are judged by how many of them the target has
const MIN_CJK = 6; // the same for Chinese, Japanese and Thai, which have no spaces: counted in characters
const WINDOW = 10; // neighbouring lines of the target that may together cover one source line
const COVERED = 0.6; // share of a line's words the target must have
// Words too common to show that a line survived. The page's own labels ("Issued by",
// "Umgesetzt mit") are skipped too, through PAGE_WORDS.
const STOP = new Set(
  "a an and are as at be by for from has have in into is it its of on or our that the their this to was were with".split(" ")
);

// A resume's printed content as lines of text, header first, in print order.
export function resumeLines(resume) {
  const out = INFO.map((k) => resume.info[k]).filter((v) => typeof v === "string" && v.trim());
  // Section headings are left out: they're the page's words, not the user's.
  for (const section of expectedContent(resume)) {
    if (section.tags) out.push(...section.tags);
    for (const e of section.entries) out.push(e.title, e.org, e.dates.join(" – "), ...e.bullets);
  }
  return out.flatMap((l) => stripInline(String(l)).split("\n")).map((l) => l.trim()).filter(Boolean);
}

export class CompareError extends Error {}

// Reads a PDF, a text or Markdown file, or a resume file, as lines of text.
export async function readContent(path) {
  const ext = extname(path).toLowerCase();
  if (ext === ".pdf") {
    const { pages, empty, warning } = await extractText(path);
    if (empty) throw new CompareError(warning); // an empty source would "match" anything
    return { kind: "pdf", lines: pages.join("\n").split("\n") };
  }
  if (ext === ".json") {
    const { resume } = await readResumeFile(path);
    return { kind: "resume", lines: resumeLines(resume) };
  }
  if ([".docx", ".doc", ".odt", ".pages", ".rtf"].includes(ext)) {
    throw new CompareError(`Can't read ${ext} files. Save it as PDF or plain text first, or read it and compare against that text.`);
  }
  return { kind: "text", lines: (await readFile(path, "utf8")).split("\n") };
}

// Inline content for the library and MCP: a resume object or plain text.
export function contentOf(value) {
  if (typeof value === "string") return { kind: "text", lines: value.split("\n") };
  const { resume } = parseResumeText(JSON.stringify(value));
  return { kind: "resume", lines: resumeLines(resume) };
}

// Chinese, Japanese and Thai are written without spaces, so a line is compared
// by its pairs of neighbouring characters: the same on every machine.
const SPACELESS = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]+/gu;
const HAS_SPACELESS = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u;
const WORD = /[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N}+#.'-]*[\p{L}\p{M}\p{N}+#]|[\p{L}\p{M}\p{N}]/gu;
function wordsAndPairs(text) {
  const f = flat(text);
  const pairs = [];
  let cjk = 0;
  const rest = f.replace(SPACELESS, (run) => {
    const chars = [...run];
    cjk += chars.length;
    if (chars.length === 1) pairs.push(run);
    for (let i = 0; i + 1 < chars.length; i += 1) pairs.push(chars[i] + chars[i + 1]);
    return " ";
  });
  return { words: rest.match(WORD) ?? [], pairs, cjk };
}
const words = (text) => {
  const { words: w, pairs } = wordsAndPairs(text);
  return [...w, ...pairs];
};
// "1,200" and "1200" are the same number; "40%" is "40". Digits of any script count (flat makes them 0-9).
// A comma between groups of exactly three digits is a thousands separator ("1,200" is "1200");
// any other comma is a decimal one, so "3,1%" is not "31%".
const numbers = (text) =>
  (flat(text).match(/\d[\d,.]*/g) ?? []).map((n) => {
    const t = n.replace(/[,.]+$/, "");
    return /^\d{1,3}(,\d{3})+$/.test(t) ? t.replace(/,/g, "") : t;
  });
const MONTHS = new Set("jan january feb february mar march apr april may jun june jul july aug august sep sept september oct october nov november dec december".split(" "));

// Names and acronyms: capitalised words (Mixpanel, AWS, Kubernetes) and words
// with inner capitals or digits (TypeScript, S3). In a sentence, the first
// word of the sentence doesn't count; short lines (a skill, a job title) count
// whole.
function names(raw) {
  const out = [];
  // Chinese, Japanese and Thai have no capitals, and run into digits without a space: only the Latin words between them are names.
  const line = raw.replace(SPACELESS, " ");
  const tokens = line.match(/[\p{L}\p{N}][\p{L}\p{N}+#.'-]*[\p{L}\p{N}+#]|[\p{L}\p{N}]/gu) ?? [];
  const starts = new Set();
  if (tokens.length >= 4) line.replace(/(^|[.!?:;•]\s+|\s[-–—]\s+)([\p{L}\p{N}][\p{L}\p{N}+#.'-]*)/gu, (_, __, w) => starts.add(w));
  for (const t of tokens) {
    const inner = /\p{Ll}\p{Lu}|\p{L}\d|\d\p{L}/u.test(t);
    const capital = /^\p{Lu}/u.test(t) && t.length > 1;
    if (inner || (capital && !starts.has(t))) out.push(t);
  }
  return out;
}

export function compareContent(source, target) {
  const targetText = target.lines.join("\n");
  const sourceText = source.lines.join("\n");
  const sourceWords = new Set(words(sourceText));
  const sourceNumbers = new Set(numbers(sourceText));
  // The source's lines, each with its words and numbers: a number must come from the line it is printed in.
  const sourceLines = source.lines.map((l) => ({ words: new Set(words(l)), numbers: new Set(numbers(l)) })).filter((l) => l.words.size);
  const targetLines = target.lines.map((l) => words(l));
  // A source line counts as covered when up to 10 neighbouring target lines (a bullet wraps in a PDF, a row of skills is one line to read and many to write) hold its words.
  const coverage = (w) => {
    let best = 0;
    for (let i = 0; i < targetLines.length; i += 1) {
      const have = new Set();
      for (let n = 0; n < WINDOW && i + n < targetLines.length; n += 1) {
        targetLines[i + n].forEach((x) => have.add(x));
        best = Math.max(best, w.filter((x) => have.has(x)).length / w.length);
      }
      if (best === 1) break;
    }
    return best;
  };

  // Every line with something to lose is checked. A line of three or more content words may be
  // reworded (60% of its words must remain); a shorter one (a skill, a title, a school, a company)
  // must have every word. Lines with no words of their own (dates, page numbers, headings) are skipped.
  const judged = [];
  const missing = [];
  let exact = 0;
  let skipped = 0;
  for (const raw of source.lines) {
    const line = raw.trim();
    if (!line) continue;
    const { cjk } = wordsAndPairs(line);
    const w = words(line).filter((x) => (x.length > 1 || /\d/.test(x) || HAS_SPACELESS.test(x)) && !STOP.has(x) && !PAGE_WORDS.has(x));
    const datey = w.every((x) => /^[\d.,/%+-]+$/.test(x) || MONTHS.has(x));
    if (!w.length || datey) {
      skipped += 1;
      continue;
    }
    const long = w.length >= MIN_WORDS || cjk >= MIN_CJK;
    const found = coverage(w);
    judged.push(line);
    if (!long) exact += 1;
    if (long ? found < COVERED : found < 1) missing.push({ line, found: Math.round(found * 100) / 100 });
  }

  // Content the target has that the source doesn't, in any case: a line with words the source never uses
  // (a skill, a degree, a company, a reworded claim), and a number printed in a line other than its own.
  const added = [];
  const movedNumbers = [];
  for (const raw of target.lines) {
    const line = raw.trim();
    if (!line) continue;
    const { cjk } = wordsAndPairs(line);
    const w = [...new Set(words(line))].filter((x) => (x.length > 1 || /\d/.test(x) || HAS_SPACELESS.test(x)) && !STOP.has(x) && !PAGE_WORDS.has(x));
    if (!w.length || w.every((x) => /^[\d.,/%+-]+$/.test(x) || MONTHS.has(x))) continue;
    const fresh = w.filter((x) => !sourceWords.has(x) && !/^[\d.,/%+-]+$/.test(x));
    const long = w.length >= MIN_WORDS || cjk >= MIN_CJK;
    if (long ? fresh.length / w.length > 1 - COVERED : fresh.length > 0) added.push({ line, newWords: fresh.slice(0, 8) });
    const mine = numbers(line).filter((n) => sourceNumbers.has(n));
    if (mine.length) {
      const own = sourceLines
        .map((l) => ({ l, score: w.filter((x) => l.words.has(x)).length / w.length }))
        .filter((x) => x.score >= 1 - COVERED)
        .sort((a, b) => b.score - a.score);
      if (own.length) {
        const top = own[0].score;
        const homes = own.filter((x) => x.score >= top - 0.15);
        const lost = mine.filter((n) => !homes.some((h) => h.l.numbers.has(n)));
        if (lost.length) movedNumbers.push({ line, numbers: [...new Set(lost)] });
      }
    }
  }

  const newNumbers = [...new Set(numbers(targetText))].filter((n) => !sourceNumbers.has(n));
  const newNames = [...new Set(target.lines.flatMap(names))].filter((n) => !sourceWords.has(flat(n)) && !PAGE_WORDS.has(flat(n)) && !MONTHS.has(flat(n)));

  return {
    ok: missing.length === 0 && newNumbers.length === 0 && newNames.length === 0 && added.length === 0 && movedNumbers.length === 0,
    source: { kind: source.kind, lines: judged.length, exactChecked: exact, skipped, total: judged.length + skipped },
    target: { kind: target.kind },
    coverage: judged.length ? Math.round(((judged.length - missing.length) / judged.length) * 100) / 100 : 1,
    missing,
    newNumbers,
    newNames,
    added,
    movedNumbers,
  };
}

export async function compareFiles(sourcePath, targetPath) {
  return compareContent(await readContent(sourcePath), await readContent(targetPath));
}
