import { LIMITS } from "./limits.js";
import { findDates, isDateOnly } from "./dates.js";
import { LANGUAGES, headingKind } from "./headings.js";
import { classify, isNoise, looksLikeAddress, pieces } from "./contact.js";
import { parseEntries, worst } from "./entries.js";
import { languageEntries, tags } from "./skills.js";
import { companyScore, titleScore } from "./words.js";
import { fromLinkedinTables } from "./fromLinkedin.js";
import { TITLES, blankInfo } from "./parts.js";

export { TITLES, blankInfo };

// From lines to parts of a resume. A part is one thing to confirm: the name and contact details,
// the summary, the experience, and so on. Every line either lands in a part or is
// handed back under `unplaced`; nothing is rewritten and nothing is dropped.
//
// part: { id, title, heading, sure, info? | text? | entries? | tags?, language? }
// result: { kind, language, parts: [...], unplaced: [{ text, where }] }

const ORDER = ["contact", "summary", "experience", "education", "skills", "projects", "certificates", "languages", "volunteering", "achievements", "interests", "references"];
const ENTRY_KINDS = ["experience", "education", "projects", "certificates", "volunteering"];
const TAG_KINDS = ["skills", "interests", "achievements"];

const median = (list) => {
  const sorted = [...list].sort((a, b) => a - b);
  return sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0;
};

// ---- lines: join wrapped lines, mark headings ----

const joinText = (a, b) => {
  const last = a.split(" ").at(-1);
  if (/[-‐]$/.test(a) && /^\p{Ll}/u.test(b)) return a + b;
  // A web address broken where the column ended carries on without a space.
  if (/[/@]/.test(last) && /\./.test(last) && (last.length >= 16 || /[/@._-]$/.test(last)) && !/^[(\[]/.test(b)) return a + b;
  return `${a} ${b}`;
};

function continues(p, l) {
  if (p.logical || l.logical || l.page !== p.page || l.col !== p.col || l.bullet) return false;
  if (l.parts.length !== 1 || p.parts.length > 1) return false;
  if (Math.abs(l.size - p.size) > 1.5 || l.gap >= 2.3) return false;
  // It wrapped if the next word would not have fitted in what was left of the line.
  const slack = p.right - p.x2;
  const word = l.text.split(/\s+/)[0].length * 0.52 * p.size;
  if (slack > word + 0.5 * p.size || slack > 0.35 * (p.right - p.x)) return false;
  if (!(p.bullet || p.merged || p.text.length > 40 || (/^\S+$/.test(p.text) && p.text.length >= 20))) return false;
  if (l.x < p.x - 1) return false;
  // A line that opens with a date range is the header of a job or a school: what follows is not its wrap.
  if (!p.bullet && !p.merged) {
    const d = findDates(p.text);
    if (d && (d.kind === "range" || d.kind === "since") && d.start <= 2) return false;
  }
  if (headingKind(l.text) || isDateOnly(l.text)) return false;
  // A sentence that ended, then a capital: the next paragraph (or bullet without its mark).
  if (/[.!?]["')\]]?$/.test(p.text) && /^[\p{Lu}\d]/u.test(l.text)) return false;
  if (classify(l.text) || classify(p.text)?.field === "email") return false;
  return true;
}

function prepare(raw) {
  const out = [];
  for (const l of raw) {
    const p = out.at(-1);
    if (p && continues(p, l)) {
      p.text = joinText(p.text, l.text);
      p.parts = [p.text];
      p.x2 = l.x2;
      p.merged = true;
    } else out.push({ ...l, parts: [...l.parts] });
  }
  return out;
}

const caps = (t) => t.replace(/[^\p{L}]/gu, "").length >= 3 && t === t.toUpperCase() && t !== t.toLowerCase();

// ---- the top of the resume: name, headline, contact details, summary ----

const PARTICLE = /^(?:van|von|de|del|della|der|den|da|di|dos|das|du|la|le|bin|ibn|al|el|y|e|st\.?|ter|ten)$/i;
const nameLike = (text) => {
  if (text.length > 44 || /[\d@:/]/.test(text) || /[.!?]$/.test(text)) return false;
  const words = text.split(/\s+/);
  if (words.length < 2 || words.length > 5) return false;
  if (titleScore(text) > 0) return false;
  return words.every((w) => /^\p{Lu}[\p{L}.'’-]*$/u.test(w) || PARTICLE.test(w));
};

function readTop(top, links, bodySize, { strict = false } = {}) {
  const info = blankInfo();
  const left = [];
  const cand = [];
  const note = (field, value) => {
    if (!info[field]) {
      info[field] = value;
      return true;
    }
    return false;
  };
  for (const l of top) {
    if (isNoise(l.text)) continue;
    const ps = pieces(l);
    const found = ps.map((p) => classify(p));
    if (!found.some(Boolean) && !(ps.length > 1 && ps.some((p) => looksLikeAddress(p)))) {
      cand.push(l);
      continue;
    }
    // A line that mixes details with other words: each detail goes to its field, and each of the
    // other pieces is read as a line of its own (a headline, a place).
    ps.forEach((p, i) => {
      const c = found[i];
      if (c) {
        if (!note(c.field, c.value)) left.push({ text: p, where: "Contact details" });
      } else if (ps.length > 1 && !info.address && (looksLikeAddress(p) || (found.some(Boolean) && /^\p{Lu}[\p{L}.'-]+(?: \p{Lu}[\p{L}.'-]+){0,2}$/u.test(p) && !titleScore(p)))) info.address = p;
      else cand.push({ ...l, text: p, parts: [p], virtual: true });
    });
  }
  // A name set in big type in a narrow column wraps onto two or three lines: join them.
  for (let i = 0; i < Math.min(cand.length, 6) - 1; i++) {
    const a = cand[i];
    const b = cand[i + 1];
    const word = /^\p{Lu}[\p{L}.'’-]*$/u;
    if (a.virtual || b.virtual || a.bullet || b.bullet || a.col !== b.col || a.parts.length > 1 || b.parts.length > 1) continue;
    if (Math.abs(a.size - b.size) > 0.6 || a.size < bodySize * 1.15 || (nameLike(a.text) && !/-$/.test(a.text))) continue;
    if (![...a.text.split(/\s+/), ...b.text.split(/\s+/)].every((w) => word.test(w) || PARTICLE.test(w))) continue;
    const text = /-$/.test(a.text) ? a.text + b.text : `${a.text} ${b.text}`;
    if (titleScore(text) > 0 || text.split(/\s+/).length > 5) continue;
    cand.splice(i, 2, { ...a, text, parts: [text], merged: true });
    i--;
  }
  // The name: a short capitalised line, the biggest of the first few, or a title style.
  const firsts = cand.slice(0, 8).filter((l) => !l.bullet && nameLike(l.text));
  const styled = firsts.find((l) => l.style === "heading");
  const nameLine = styled ?? firsts.reduce((a, b) => (b.size > a.size + 0.5 ? b : a), firsts[0]);
  if (nameLine) info.name = nameLine.text;
  const after = nameLine ? cand.slice(cand.indexOf(nameLine) + 1) : cand;
  const unused = new Set(cand.filter((l) => l !== nameLine));
  // The headline: the first short line after the name that is not a place.
  const subtitle = after.find((l) => !l.bullet && l.text.length <= 90 && l.text.split(/\s+/).length <= 12 && !/[.!?]$/.test(l.text) && !(looksLikeAddress(l.text) && !titleScore(l.text)));
  if (subtitle && (titleScore(subtitle.text) > 0 || (subtitle === after[0] && !subtitle.virtual && !(strict && caps(subtitle.text))))) {
    info.subtitle = subtitle.text;
    unused.delete(subtitle);
  }
  for (const l of [...unused]) {
    if (!info.address && !l.bullet && looksLikeAddress(l.text) && !titleScore(l.text) && l.text.split(/\s+/).length <= 7) {
      info.address = l.text;
      unused.delete(l);
    }
  }
  const summary = [];
  for (const l of cand.filter((x) => unused.has(x))) {
    const abbreviation = companyScore(l.text) > 0 && l.text.split(/\s+/).length <= 6;
    if (l.text.split(/\s+/).length >= 8 || (/[.!?]$/.test(l.text) && !abbreviation) || (l.bullet && summary.length)) summary.push(l.text);
    else left.push({ text: l.text, where: "The top of the page" });
  }
  info.userdesc = summary.join("\n");
  for (const url of links) {
    const c = classify(url);
    if (c && c.field !== "contact") note(c.field, c.value);
  }
  return { info, left };
}

// A "Contact" section: the same readers, with the lines left over handed back.
function readContactBlock(block, info) {
  const left = [];
  for (const l of block) {
    const rest = [];
    const ps = pieces(l);
    for (const p of ps) {
      const c = classify(p);
      if (c && !info[c.field]) info[c.field] = c.value;
      else if (!c && !info.address && looksLikeAddress(p)) info.address = p;
      else rest.push(p);
    }
    if (rest.length) left.push({ text: rest.join(" "), where: "Contact details" });
  }
  return left;
}

// ---- the whole thing ----

export function understand(doc, { now = () => Date.now() } = {}) {
  if (doc.kind === "linkedin") return fromLinkedinTables(doc.tables);
  const started = now();
  const lines = prepare(doc.lines);
  const sizes = new Map();
  for (const l of lines) if (!l.bullet) sizes.set(Math.round(l.size), (sizes.get(Math.round(l.size)) ?? 0) + l.text.length);
  const bodySize = [...sizes.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 10;
  const linkedin = lines.some((l) => /^top skills$/i.test(l.text)) || lines.some((l) => /\(linkedin\)\s*$/i.test(l.text));

  // headings
  const seen = new Set();
  lines.forEach((l, i) => {
    l.h = null;
    if (l.bullet || l.parts.length !== 1 || l.text.length > 60) return;
    const h = headingKind(l.text);
    if (h) {
      l.h = h;
      seen.add(l.col);
      return;
    }
    const next = lines[i + 1];
    const styled = l.style === "heading" && l.text.length <= 40 && seen.has(l.col);
    const loud = seen.has(l.col) && next && !next.h && l.text.split(/\s+/).length <= 4 && !/\d/.test(l.text) && ((caps(l.text) && l.text.replace(/[^\p{L}]/gu, "").length >= 5 && !caps(next.text) && !(lines[i - 1] && lines[i - 1].col === l.col && caps(lines[i - 1].text))) || l.size >= bodySize * 1.15) && !isDateOnly(l.text) && !nameLike(l.text);
    if ((styled || loud) && next && !headingKind(next.text)) l.custom = true;
  });

  // blocks: a heading and the lines under it; lines before the first heading, and after a change of column, are loose
  // Two columns of equal width read as one flow: the second picks up where the first left off.
  const spanOf = new Map();
  for (const l of lines) {
    const key = `${l.page}:${l.col}`;
    const w = spanOf.get(key) ?? { a: Infinity, b: -Infinity };
    spanOf.set(key, { a: Math.min(w.a, l.x), b: Math.max(w.b, l.x2) });
  }
  const widthOf = (l) => {
    const w = spanOf.get(`${l.page}:${l.col}`);
    return w ? w.b - w.a : 0;
  };
  const flows = (a, b) => !a.logical && !b.logical && a.page === b.page && Math.min(widthOf(a), widthOf(b)) >= 0.6 * Math.max(widthOf(a), widthOf(b)) && b.col === a.col + 1;
  const blocks = [{ head: null, lines: [], col: lines[0]?.col ?? 0 }];
  let current = blocks[0];
  let prev = null;
  for (const l of lines) {
    if (l.h || l.custom) {
      current = { head: l, lines: [], col: l.col };
      blocks.push(current);
    } else if (prev && l.col !== prev.col) {
      // A new page that goes back to an earlier column carries on that column's section.
      const again = l.page !== prev.page ? [...blocks].reverse().find((b) => b.col === l.col && b.head) : null;
      if (again) current = again;
      else if (current.head && flows(prev, l)) l.cont = true;
      else {
        current = { head: null, lines: [], col: l.col };
        blocks.push(current);
      }
      current.lines.push(l);
    } else current.lines.push(l);
    prev = l;
  }

  const votes = {};
  const left = [];
  const top = [];
  const bySection = new Map();
  const customs = [];
  for (const b of blocks) {
    if (!b.head) {
      top.push(...b.lines);
      continue;
    }
    if (b.head.h) {
      const { id, langs } = b.head.h;
      for (const lang of langs) votes[lang] = (votes[lang] ?? 0) + 1 / langs.length;
      if (!bySection.has(id)) bySection.set(id, []);
      bySection.get(id).push(b);
    } else customs.push(b);
  }
  if (now() - started > LIMITS.parseMs) throw new Error("slow");

  // No heading we know at all. With dated lines it is probably a list of jobs without a heading: read
  // it as that, and say so. Without them (a language we do not read) keep every line and say that.
  let note = null;
  let guessedExperience = false;
  if (!bySection.size && !customs.length && top.length >= 6) {
    const at = top.findIndex((l, i) => i >= 1 && l.parts.length >= 1 && !l.bullet && l.text.length <= 90 && l.parts.some((p) => { const d = findDates(p); return d && (d.kind === "range" || d.kind === "since"); }));
    const shoutedHeadings = top.filter((l) => !l.bullet && l.parts.length === 1 && l.text.split(/\s+/).length <= 4 && caps(l.text) && !isDateOnly(l.text) && !classify(l.text)).length;
    if (at > 0 && shoutedHeadings < 2) {
      bySection.set("experience", [{ head: { text: "" }, lines: top.slice(at) }]);
      top.splice(at);
      guessedExperience = true;
    } else note = "headings";
  }

  const parts = [];
  const info = blankInfo();
  const topRead = readTop(top, doc.links ?? [], bodySize, { strict: Boolean(note) });
  Object.assign(info, topRead.info);
  left.push(...topRead.left);
  for (const b of bySection.get("contact") ?? []) left.push(...readContactBlock(b.lines, info));
  for (const b of bySection.get("summary") ?? []) info.userdesc = [info.userdesc, ...b.lines.map((l) => l.text)].filter(Boolean).join("\n");
  const contactSure = info.name && info.email ? "high" : info.name || info.email ? "medium" : "low";
  parts.push({ id: "contact", title: TITLES.contact, heading: bySection.get("contact")?.[0]?.head.text ?? null, sure: contactSure, info });
  if (info.userdesc) parts.push({ id: "summary", title: TITLES.summary, heading: bySection.get("summary")?.[0]?.head.text ?? null, sure: bySection.has("summary") ? "high" : "medium", text: info.userdesc });

  const grouped = (id) => (bySection.get(id) ?? []).flatMap((b) => b.lines);
  for (const id of ORDER.slice(2)) {
    const blocksOf = bySection.get(id);
    if (!blocksOf) continue;
    const heading = blocksOf[0].head.text;
    const block = grouped(id);
    if (ENTRY_KINDS.includes(id)) {
      const { entries, left: more } = parseEntries(block, id, { companyFirst: linkedin });
      left.push(...more);
      if (entries.length) parts.push({ id, title: TITLES[id], heading, sure: worst(entries.map((e) => e.sure)), entries: entries.slice(0, LIMITS.entries) });
    } else if (TAG_KINDS.includes(id)) {
      const t = tags(block, { commas: id !== "achievements" });
      left.push(...t.left);
      if (t.tags.length) parts.push({ id, title: TITLES[id], heading, sure: "high", tags: t.tags.slice(0, 300) });
    } else if (id === "languages") {
      const entries = languageEntries(block).map((f) => ({ fields: f, sure: f.level ? "high" : "medium", unread: f.level ? [] : ["level"] }));
      if (entries.length) parts.push({ id, title: TITLES[id], heading, sure: worst(entries.map((e) => e.sure)), entries });
    } else if (id === "references") {
      for (const l of block) left.push({ text: l.text, where: "References" });
    }
  }
  for (const b of customs) {
    const { entries, left: more } = parseEntries(b.lines, "custom");
    left.push(...more);
    if (entries.length) parts.push({ id: `custom-${parts.length}`, title: b.head.text, heading: b.head.text, sure: "low", custom: true, entries });
  }

  if (guessedExperience) for (const p of parts) if (p.id === "experience") p.sure = worst([p.sure, "medium"]);
  const language = Object.entries(votes).sort((a, b) => b[1] - a[1])[0]?.[0];
  return { kind: doc.kind, language: LANGUAGES.includes(language) ? language : "en", parts, unplaced: left.filter((x) => x.text), ...(note && { note }) };
}
