// The check before saving: what is wrong with a resume, what could be stronger, and what is fine.
// Pure, and shared by the editor's Check screen, the command line (`shortlist-resume check`) and
// both MCP servers (`check_resume`). It reads the resume's data only; whether the printed page's
// text can be read is checked on the page itself (the Check screen, `ats-check`).
//
//   check(resume, pages) -> { faults, hints, fine }
//
// - faults: real problems (a missing name, a link that cannot open, an end date before a start date).
// - hints: gentle wording notes. Each one quotes the person's own text and asks a question. They
//   apply to English text only; other languages get the faults.
// - fine: plain sentences for what was checked and is in order.
// There is never a score, a percentage or a claim about what any employer or software will do.
//
// Each item: { id, rule, title, detail, quote?, where: { section, index?, field?, role? } | { view } }
// `id` depends on the rule and the person's words, so a hint they dismissed stays dismissed until
// the words change. `where` says what to open: a section's field (the editor's own names), or a
// screen ("look" for the page length and the photo).
import { bulletLines } from "./bullets";
import { adLanguage, nonLatinShare } from "./keywords";
import { LIMITS, isCustom, safeUrl } from "./model";
import { present } from "./entries";
import { stripInline } from "./inlineText";

const text = (v) => (typeof v === "string" ? v.trim() : "");
const trim = (s, n = 70) => {
  const flat = String(s).replace(/\s+/g, " ").trim();
  return flat.length > n ? `${flat.slice(0, n - 1).trimEnd()}…` : flat;
};
const hash = (s) => {
  let h = 0x811c9dc5;
  for (const ch of String(s)) h = Math.imul(h ^ ch.codePointAt(0), 0x01000193) >>> 0;
  return h.toString(36);
};
const quoted = (s, n) => `“${trim(stripInline(s), n)}”`;
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const NUMBER_WORDS = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const words = (n) => NUMBER_WORDS[n] ?? String(n);

const item = (rule, key, where, title, detail, quote) => ({
  id: `${rule}:${hash(`${where.section ?? where.view}|${key}`)}`,
  rule,
  title,
  detail,
  ...(quote ? { quote } : {}),
  where,
});

// ---- where each thing lives ----

const SECTION_NAMES = {
  experience: "job",
  education: "place of study",
  projects: "project",
  certificates: "certificate",
  volunteering: "volunteer role",
  languages: "language",
  references: "reference",
};
const aboutEntry = (section, e) => {
  const head = { experience: [e.postname, e.company], education: [e.school, e.course], volunteering: [e.role, e.org], projects: [e.name], certificates: [e.name], references: [e.name, e.relation], languages: [e.name] }[section] ?? [e.title, e.subtitle];
  const [a, b] = head.map(text);
  return a && b ? `${a} at ${b}` : a || b || "";
};

// Every entry that has text: [{ section, index, entry, label }].
function entries(resume) {
  const out = [];
  for (const section of ["experience", "education", "projects", "certificates", "volunteering", "languages", "references"]) {
    (resume[section] ?? []).forEach((entry, index) => {
      if (present([entry]).length) out.push({ section, index, entry, label: aboutEntry(section, entry) });
    });
  }
  for (const c of resume.custom ?? []) {
    c.entries.forEach((entry, index) => {
      if (present([entry]).length) out.push({ section: c.id, index, entry, label: aboutEntry(c.id, entry) });
    });
  }
  return out;
}

// The points of one entry: [{ field, role?, lines }]. Each line is one point of the person's own words.
function pointFields(section, entry) {
  const own = { experience: "expdesc", education: "ach", projects: "desc", certificates: "desc", volunteering: "desc" }[section] ?? (isCustom(section) ? "desc" : null);
  const out = own && entry[own] ? [{ field: own, lines: bulletLines(entry[own]) }] : [];
  (entry.roles ?? []).forEach((role, r) => out.push({ field: "expdesc", role: r, lines: bulletLines(role.expdesc) }));
  return out.filter((p) => p.lines.length);
}

// ---- dates ----

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const FULL = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const PRESENT = /\b(present|current|currently|now|ongoing|today|to date|till date|date)\b/i;

// { year, month?, present?, style } from "Apr 2022", "04/2022", "2022", "Present"; null when it has no year.
// Digits of any script (Arabic-Indic, Devanagari, full-width) become 0-9, so the dates can be read.
// (Every common digit block is ten code points in a row, starting at its zero.)
function digitValue(d) {
  const cp = d.codePointAt(0);
  let value = 0;
  while (value < 9 && /^\p{Nd}$/u.test(String.fromCodePoint(cp - value - 1))) value += 1;
  return value;
}
const asciiDigits = (v) => String(v).replace(/\p{Nd}/gu, (d) => String(digitValue(d)));
const ERAS = { 令和: 2018, 平成: 1988, 昭和: 1925, 大正: 1911 };
export function readDate(value) {
  let s = asciiDigits(text(value));
  if (!s) return null;
  // Japanese eras: 令和4年 is 2022. 元 means the first year.
  s = s.replace(/(令和|平成|昭和|大正)\s*(元|\d{1,2})\s*年?/, (_, era, n) => String(ERAS[era] + (n === "元" ? 1 : +n)));
  if (PRESENT.test(s) && !/\d{4}/.test(s)) return { present: true, style: "present" };
  const year = s.match(/(?<!\d)(\d{4})(?!\d)/);
  if (!year) return null;
  const lower = s.toLowerCase();
  const name = lower.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*\.?/);
  const numeric = s.match(/(?<!\d)(\d{1,2})\s*[/.-]\s*\d{4}/) ?? s.match(/\d{4}\s*[/.-]\s*(\d{1,2})(?!\d)/) ?? s.match(/\d{4}\s*年\s*(\d{1,2})\s*月/);
  let month;
  let style = "year";
  if (name) {
    month = MONTHS.indexOf(name[1].slice(0, 3)) + 1;
    style = FULL.some((f) => f !== "may" && new RegExp(`\\b${f}\\b`).test(lower)) ? "month-long" : "month-short";
  } else if (numeric && +numeric[1] >= 1 && +numeric[1] <= 12) {
    month = +numeric[1];
    style = "numeric";
  }
  return { year: +year[1], ...(month ? { month } : {}), style };
}

const order = (d) => d.year * 12 + (d.month ?? 1) - 1;

// ---- links, email, phone ----

// Why a link can not open, in plain words, or null when it can.
export function linkProblem(value, { needsPath = false, site = null } = {}) {
  const v = text(value);
  if (!v) return null;
  if (/\s/.test(v)) return "It has a space in it.";
  const url = safeUrl(v);
  if (!url) return "It does not start the way a web address does.";
  if (/^(mailto|tel):/i.test(url)) return null;
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return "It is not a whole web address.";
  }
  if (!/^[a-z\d-]+(\.[a-z\d-]+)*\.[a-z]{2,}$/i.test(parsed.hostname)) return "The part before the first slash is not a site name, like github.com.";
  if (site && !new RegExp(`(^|\\.)${site.domain.replace(".", "\\.")}$`, "i").test(parsed.hostname)) return `It is not a ${site.name} address. It should be on ${site.domain}.`;
  const path = parsed.pathname.replace(/\/+$/, "");
  // A profile address ends with the person's name: github.com/maya, linkedin.com/in/maya.
  if (needsPath && (!path || /^\/(in|company|school|pub|profile)$/i.test(path)) && !parsed.search) return "It is missing the last part of the address.";
  return null;
}

const EMAIL = /^[^\s@.](?:[^\s@]*[^\s@.])?@(?!-)[^\s@.]+(\.[^\s@.]+)*\.\p{L}{2,}$/u;
const EMAIL_LABELS = (v) => !v.split("@")[1].split(".").some((l) => l.startsWith("-") || l.endsWith("-")) && !/\.\./.test(v.split("@")[0]);
const emailProblem = (v) => (text(v) && !(EMAIL.test(text(v)) && EMAIL_LABELS(text(v))) ? "An email address has a name, an @ and a site, like name@example.com." : null);

// One phone number, or several written together ("a / b", "a; b", "a or b"), with an optional
// label ("tel:", "(mobile)"). Digits of any script count.
function onePhoneProblem(raw) {
  const v = raw.trim();
  if (!v) return null;
  const main = v.replace(/\b(ext|extension|x)\.?\s*\p{Nd}+\s*$/iu, "");
  if (/[^\p{Nd}\s+().\-–/]/u.test(main)) return "A phone number has digits, and can have spaces, brackets and a plus sign.";
  const digits = asciiDigits(main).replace(/\D/g, "");
  if (digits.length < 6) return "It has too few digits for a phone number.";
  if (digits.length > 15) return "It has too many digits for a phone number.";
  if (/^(\d)\1+$/.test(digits) || (digits.length <= 8 && ("01234567890".includes(digits) || "98765432109".includes(digits)))) return "These digits look like a placeholder, not a real number.";
  return null;
}

export function phoneProblem(value) {
  let v = text(value);
  if (!v) return null;
  v = v
    .replace(/\([^)\p{Nd}]*\)/gu, " ") // (mobile), (work)
    .replace(/^\s*[\p{L}. ]{2,20}:\s*/u, "") // tel:, Mobile:
    .replace(/\b(mobile|cell|phone|tel|work|home|office|whatsapp|m|t)\b[:.]?/giu, " ");
  const parts = v.split(/\s*(?:[;|,]|\s\/\s|\bor\b|\band\b|&)\s*/iu).filter((p) => p.trim());
  if (!parts.length) return "A phone number has digits, and can have spaces, brackets and a plus sign.";
  for (const part of parts) {
    const bad = onePhoneProblem(part);
    if (bad) return bad;
  }
  return null;
}

// Links written inside text, [words](address).
// The lengths are capped so a field full of "[" cannot make the match slow.
const INLINE_LINK = /\[([^\]\n[]{1,300})\]\(([^)\s]{1,2000})\)/g;

// ---- English ----

// English wording rules apply when the page is set to English and the text reads as English.
function readsEnglish(resume) {
  if ((resume.theme?.language ?? "en") !== "en") return false;
  const sample = [resume.info?.userdesc, ...entries(resume).flatMap(({ section, entry }) => pointFields(section, entry).flatMap((p) => p.lines))].filter(Boolean).join(" ");
  if (!sample.trim()) return true;
  return nonLatinShare(sample) < 0.3 && adLanguage(sample) === "en";
}

const DUTY_START = /^(responsible for|responsibilities (?:include|included)|duties (?:include|included)|in charge of|tasked with|accountable for|helped (?:with|to)|assisted (?:with|in)|involved (?:in|with)|worked on|worked with|participated in)\b/i;
const FILLER = [
  "team player", "hard-working", "hard working", "detail-oriented", "detail oriented", "results-driven", "results driven", "self-motivated", "go-getter", "think outside the box",
  "passionate", "dynamic", "synergy", "etc", "various", "stuff", "really", "very", "just",
];
const FILLER_ASK = {
  "team player": "What did your team get done because of you?",
  "hard-working": "What did the hard work produce?",
  "hard working": "What did the hard work produce?",
  "detail-oriented": "Where did your attention to detail catch something?",
  "detail oriented": "Where did your attention to detail catch something?",
  "results-driven": "Which result would you name?",
  "results driven": "Which result would you name?",
  "self-motivated": "What did you start without being asked?",
  "go-getter": "What did you go and get?",
  "think outside the box": "What did you do that was new?",
  passionate: "What have you done that shows it?",
  dynamic: "What changed, and what did you do about it?",
  synergy: "What did two things together make possible, in plain words?",
  etc: "Could you name the rest, or leave this out?",
  various: "Which ones? Naming them reads stronger.",
  stuff: "What was it, exactly?",
  really: "Does the sentence still work without it?",
  very: "Does the sentence still work without it?",
  just: "Does the sentence still work without it?",
};
const LONG_WORDS = 36;
const LONG_CHARS = 260;
const firstWord = (line) => stripInline(line).replace(/^[^\p{L}\p{N}]+/u, "").split(/\s+/)[0]?.toLowerCase().replace(/[^\p{L}\p{N}'’-]/gu, "") ?? "";
const hasNumber = (line) => /\d/.test(line);
// Words that cannot end a sentence.
const DANGLING = /\b(and|or|but|of|to|the|a|an|with|for|in|at|on|by|from|as|that|which|who|my|our|its|their|i|is|are|was|were|be|am|have|has|had|will|can)$/i;

// ---- the check ----

// `pages`: how many printed pages the resume takes (the editor knows; the command line counts by
// printing); null or undefined when unknown, then the length is not judged.
export function check(resume, pages = null) {
  const faults = [];
  const hints = [];
  const fine = [];
  const info = resume.info ?? {};
  const theme = resume.theme ?? {};
  const all = entries(resume);

  // -- name and contact --
  if (!/[\p{L}\p{N}]/u.test(text(info.name))) faults.push(item("name", "", { section: "info", field: "name" }, "Your name is missing", "Your name is the first thing on the page. Add it so people know whose resume this is."));
  const contacts = ["email", "contact", "linkedin", "github", "portfolio"].filter((k) => text(info[k]));
  if (!contacts.length) faults.push(item("contact", "", { section: "info", field: "email" }, "There is no way to contact you", "Add an email address or a phone number, so an employer can reply."));
  if (text(info.name) && contacts.length) fine.push("Your name and a way to contact you are there");

  // -- email and phone --
  const email = emailProblem(info.email);
  if (email) faults.push(item("email", info.email, { section: "info", field: "email" }, "Your email address looks wrong", email, quoted(info.email)));
  for (const { section, index, entry } of all.filter((e) => e.section === "references")) {
    const bad = emailProblem(entry.email);
    if (bad) faults.push(item("email", entry.email, { section, index, field: "email" }, "A reference's email address looks wrong", bad, quoted(entry.email)));
    const badPhone = phoneProblem(entry.phone);
    if (badPhone) faults.push(item("phone", entry.phone, { section, index, field: "phone" }, "A reference's phone number looks wrong", badPhone, quoted(entry.phone)));
  }
  const phone = phoneProblem(info.contact);
  if (phone) faults.push(item("phone", info.contact, { section: "info", field: "contact" }, "Your phone number looks wrong", phone, quoted(info.contact)));
  if (text(info.email) && !email && (!text(info.contact) || !phone)) fine.push(text(info.contact) ? "Your email and phone look right" : "Your email address looks right");

  // -- links --
  const links = [
    ["linkedin", "Your LinkedIn link", { name: "LinkedIn", domain: "linkedin.com" }, true],
    ["github", "Your GitHub link", { name: "GitHub", domain: "github.com" }, true],
    ["portfolio", "Your website link", null, false],
  ];
  let linkCount = 0;
  let badLinks = 0;
  for (const [field, name, site, needsPath] of links) {
    if (!text(info[field])) continue;
    linkCount += 1;
    const why = linkProblem(info[field], { needsPath, site });
    if (why) {
      badLinks += 1;
      faults.push(item("link", info[field], { section: "info", field }, `${name} will not open`, why, quoted(info[field])));
    }
  }
  for (const { section, index, entry } of all) {
    if ((section === "projects" || section === "certificates") && text(entry.link)) {
      linkCount += 1;
      const why = linkProblem(entry.link);
      if (why) {
        badLinks += 1;
        faults.push(item("link", entry.link, { section, index, field: "link" }, `A link in ${aboutEntry(section, entry) || `a ${SECTION_NAMES[section]}`} will not open`, why, quoted(entry.link)));
      }
    }
    for (const point of pointFields(section, entry)) {
      for (const line of point.lines) {
        for (const m of line.matchAll(INLINE_LINK)) {
          linkCount += 1;
          const why = linkProblem(m[2]);
          if (why) {
            badLinks += 1;
            faults.push(item("link", m[2], { section, index, field: point.field, ...(point.role !== undefined ? { role: point.role } : {}) }, "A link in your text will not open", why, quoted(m[0])));
          }
        }
      }
    }
  }
  if (linkCount && !badLinks) fine.push(linkCount === 1 ? "Your link is written correctly" : "Every link is written correctly");

  // -- entries without dates or a title, dates the wrong way round --
  let datedEntries = 0;
  for (const { section, index, entry, label } of all) {
    if (!["experience", "education", "volunteering"].includes(section)) continue;
    const ranges = [{ from: entry.from, to: entry.to, role: undefined }, ...(entry.roles ?? []).map((r, i) => ({ from: r.from, to: r.to, role: i }))];
    const kind = SECTION_NAMES[section];
    const noTitle = section === "experience" ? !text(entry.postname) : section === "education" ? !text(entry.school) && !text(entry.course) : !text(entry.role);
    if (noTitle) {
      faults.push(item("title", `${index}`, { section, index, field: { experience: "postname", education: "school", volunteering: "role" }[section] }, `One ${kind} has no ${section === "education" ? "school or course" : "title"}`, label ? `It is the one for ${label}.` : "Add a name to it, or remove it if it is empty."));
    }
    if (!ranges.some((r) => text(r.from) || text(r.to))) {
      faults.push(item("dates", `${index}`, { section, index, field: "from" }, `One ${kind} has no dates`, label ? `${label}.` : "Add when it started and when it ended.", label ? quoted(label) : undefined));
      continue;
    }
    for (const range of ranges) {
      const from = readDate(range.from);
      const to = readDate(range.to);
      if (from && to && !from.present && !to.present && (to.year < from.year || (to.year === from.year && to.month && from.month && to.month < from.month))) {
        faults.push(item("order", `${index}|${range.role ?? ""}|${range.from}|${range.to}`, { section, index, field: "to", ...(range.role !== undefined ? { role: range.role } : {}) }, `One ${kind} ends before it starts`, `${label ? `${label}: ` : ""}it starts ${text(range.from)} and ends ${text(range.to)}.`, quoted(`${text(range.from)} to ${text(range.to)}`)));
      }
      if (from || to) datedEntries += 1;
    }
  }
  if (datedEntries && !faults.some((f) => ["dates", "order", "title"].includes(f.rule))) fine.push("Every job and course has a title and dates");

  // -- the summary --
  const summary = text(info.userdesc);
  if (summary) {
    const clipped = summary.length >= LIMITS.text;
    const dangling = /[,;:\-–—(]$/.test(summary) || /…$|\.\.\.$/.test(summary) || (readsEnglish(resume) && DANGLING.test(summary.replace(/[)”"]+$/, "")));
    if (clipped || dangling) {
      faults.push(item("summary", summary.slice(-40), { section: "info", field: "userdesc" }, "Your summary seems to stop in the middle", clipped ? "It reached the longest a field can be, so the end was cut." : `It ends with “${trim(summary.slice(-24).replace(/^\S*\s/, ""), 30)}”. Finish the sentence, or take the last part out.`));
    }
  }

  // -- length --
  if (pages) {
    const first = resume.mode === "student";
    const limit = first ? 1 : 2;
    if (pages > limit) {
      faults.push(
        item("pages", String(pages), { view: "look" }, `It runs to ${words(pages).toLowerCase()} pages`, first ? "A first resume reads best on one page. Cut the oldest or least useful lines, or try a tighter look." : "Most resumes are one or two pages. Cut what is oldest or least useful, or try a tighter look.")
      );
    } else fine.push(pages === 1 ? "It fits one page" : `It fits ${words(pages).toLowerCase()} pages`);
  }

  // -- photo --
  const photo = text(info.photourl) && theme.photo !== "hidden";
  if (photo && theme.language === "en") {
    faults.push(item("photo", "", { view: "look" }, "There is a photo on the page", "Employers in English-speaking countries often prefer a resume without one, and some will set it aside. You can switch it off under More page options and keep the photo for later."));
  }

  // -- wording hints: English text only --
  if (readsEnglish(resume)) {
    const startsWith = new Map(); // first word -> [{ where, line }]
    const mixed = new Set();
    const fillers = new Map();
    const record = (list, key, value) => list.set(key, [...(list.get(key) ?? []), value]);

    const lineHints = (line, where, extra = {}) => {
      const plain = stripInline(line);
      const word = firstWord(plain);
      if (DUTY_START.test(plain.trim())) {
        const lead = plain.match(DUTY_START)[0];
        hints.push(item("duty", plain, where, `${quoted(plain, 56)}`, `This says what you looked after. What got better because of you?`, quoted(lead)));
      } else if (/^(managing|handling|overseeing|maintaining|supporting|coordinating|assisting)$/.test(word) && !hasNumber(plain) && !extra.current) {
        hints.push(item("duty", plain, where, quoted(plain, 56), "This says what the job was, not what you did with it. What changed because of you?"));
      }
      if (/^i\b/i.test(plain.trim()) && !/^i\.?[a-z]/i.test(plain.trim())) {
        hints.push(item("first-person", plain, where, quoted(plain, 56), "Resumes usually leave out the “I”. How would it read if it started with what you did?"));
      }
      const count = plain.trim().split(/\s+/).length;
      if (!extra.prose && (count > LONG_WORDS || plain.length > LONG_CHARS)) {
        hints.push(item("long", plain, where, quoted(plain, 56), `This one is ${count} words. Could it be two points, or lose its last part?`));
      }
      const lower = ` ${plain.toLowerCase()} `;
      for (const f of FILLER) {
        if (new RegExp(`(?<![\\p{L}-])${f.replace(/[-]/g, "[- ]")}(?![\\p{L}-])`, "iu").test(lower)) record(fillers, f, { where, plain });
      }
      if (!extra.prose && word.length >= 3) record(startsWith, word, { where, plain });
      return plain;
    };

    if (summary) {
      for (const sentence of [summary]) lineHints(sentence, { section: "info", field: "userdesc" }, { prose: true });
    }
    for (const { section, index, entry } of all) {
      const current = PRESENT.test(text(entry.to)) && !/\d{4}/.test(text(entry.to));
      for (const point of pointFields(section, entry)) {
        for (const line of point.lines) {
          lineHints(line, { section, index, field: point.field, ...(point.role !== undefined ? { role: point.role } : {}) }, { current });
        }
      }
    }
    for (const [word, uses] of fillers) {
      const first = uses[0];
      hints.push(item("filler", word, first.where, `“${word}”${uses.length > 1 ? ` (${uses.length} times)` : ""}`, FILLER_ASK[word] ?? "Could you say it with something you did?", quoted(first.plain, 56)));
    }
    // The same first word, again and again: twice in one entry, or four times across the resume.
    const flagged = new Set();
    for (const [word, uses] of startsWith) {
      const byEntry = new Map();
      for (const u of uses) record(byEntry, `${u.where.section}:${u.where.index}`, u);
      for (const group of byEntry.values()) {
        if (group.length >= 2) {
          flagged.add(word);
          hints.push(item("repeat", `${word}|${group[0].where.section}|${group[0].where.index}`, group[0].where, `${words(group.length)} points start with “${word.charAt(0).toUpperCase()}${word.slice(1)}”`, "Try a different first word for one of them. What else did you do?", quoted(group[0].plain, 56)));
        }
      }
    }
    for (const [word, uses] of startsWith) {
      if (!flagged.has(word) && uses.length >= 4) {
        hints.push(item("repeat", `${word}|all`, uses[0].where, `${words(uses.length)} points start with “${word.charAt(0).toUpperCase()}${word.slice(1)}”`, "Try other first words for some of them. What else did you do?", quoted(uses[0].plain, 56)));
      }
    }

    // Dates written in different ways.
    const styles = new Map();
    for (const { section, index, entry } of all) {
      if (!["experience", "education", "volunteering", "certificates"].includes(section)) continue;
      for (const value of [entry.from, entry.to, entry.certified, ...(entry.roles ?? []).flatMap((r) => [r.from, r.to])]) {
        const d = readDate(value);
        if (d && d.style !== "present") record(styles, d.style, { section, index, value });
      }
    }
    const month = ["month-short", "month-long", "numeric"].filter((s) => styles.has(s));
    if (month.length > 1) {
      const where = { section: styles.get(month[1])[0].section, index: styles.get(month[1])[0].index, field: "from" };
      mixed.add("month");
      hints.push(item("dates-style", month.join(), where, "Your dates are written in different ways", `You have ${month.map((s) => `${quoted(styles.get(s)[0].value, 20)}`).join(" and ")}. Which one do you want everywhere?`));
    }
    const sectionsWithYearOnly = new Map();
    for (const [style, list] of styles) for (const u of list) record(sectionsWithYearOnly, u.section, style);
    for (const [section, list] of sectionsWithYearOnly) {
      const set = new Set(list);
      if (!mixed.size && set.has("year") && [...set].some((s) => s !== "year")) {
        const sample = styles.get("year").find((u) => u.section === section);
        hints.push(item("dates-style", `${section}|year`, { section, index: sample.index, field: "from" }, "Some dates have a month and some only a year", `${quoted(sample.value, 20)} has no month. Do you want the months on all of them, or only years?`));
        break;
      }
    }

    if (!hints.length && (summary || all.some((e) => pointFields(e.section, e.entry).length))) fine.push("No filler words or repeated openings found");
    if (!hints.some((h) => h.rule === "dates-style") && styles.size) fine.push("Your dates are written one way");
  }

  return { faults, hints, fine };
}

// The hints that are not in `dismissed` (a list of item ids).
export const withoutDismissed = (result, dismissed = []) => ({ ...result, hints: result.hints.filter((h) => !dismissed.includes(h.id)) });

// A short plain-text version, for the command line and for a chat.
export function checkText(result) {
  const lines = [];
  const list = (title, items) => {
    if (!items.length) return;
    lines.push("", title);
    items.forEach((it, i) => lines.push(`${i + 1}. ${it.title}${it.quote && it.quote !== it.title ? ` ${it.quote}` : ""}`, `   ${it.detail}`));
  };
  list(result.faults.length ? `${plural(result.faults.length, "thing", "things")} to fix first` : "", result.faults);
  list("Could be stronger", result.hints);
  if (result.fine.length) lines.push("", "Good to go", ...result.fine.map((f) => `- ${f}`));
  return lines.join("\n").trim();
}
