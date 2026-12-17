import { findDates, isDateOnly, tidy, withoutDate } from "./dates.js";
import { classify } from "./contact.js";
import { TABLE_HEAD, companyScore, courseScore, looksLikeLocation, schoolScore, titleScore } from "./words.js";
import { plain } from "./fold.js";

// Entries: a job, a school, a project. Lines in, entries out, with every
// piece of text either in a field or handed back as "left" (never dropped).
//
// Shape of one: { fields: {<model fields>}, sure: "high" | "medium" | "low", unread: [field names we expected and did not find] }

const median = (list) => {
  const sorted = [...list].sort((a, b) => a - b);
  return sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0;
};

// The date written in one piece, if the piece is a date range or only a date.
function datesOf(part) {
  const f = findDates(part);
  if (!f) return null;
  if (f.kind === "range" || f.kind === "since") return f;
  if (withoutDate(part, f) === "") return f;
  // A lone year closing a comma list ("Northside High, 2011") is that entry's date.
  if (f.kind === "single" && /[,;(]\s*$/.test(part.slice(0, f.start)) && !part.slice(f.end).replace(/[\s)]+/g, "")) return f;
  return null;
}

function kindOf(line) {
  if (line.bullet) return { kind: "bullet" };
  if (line.parts.length && line.parts.every((p) => TABLE_HEAD.has(plain(p)))) return { kind: "tablehead" };
  let found = null;
  let at = -1;
  line.parts.forEach((p, i) => {
    if (found) return;
    const f = datesOf(p);
    if (f) {
      found = f;
      at = i;
    }
  });
  if (found) {
    const rest = line.parts.map((p, i) => (i === at ? withoutDate(p, found) : p)).join("").replace(/[\s|·•,;:–—\-()/]+/g, "");
    return { kind: rest ? "headDate" : "date", found, at };
  }
  // A sentence, but not a company name that ends in "Inc." or "Sp. z o.o.".
  const abbreviation = companyScore(line.text) > 0 && line.text.split(/\s+/).length <= 6;
  const long = line.text.length > 90 || (/[.!?]$/.test(line.text) && !abbreviation);
  return { kind: long ? "text" : "head" };
}

const hasDate = (k) => k.kind === "date" || k.kind === "headDate";

// Splits lines into entries: a header (a title, a company, dates in any order), then a body
// (bullets and sentences). A new entry starts where a header starts after a body, at a second date,
// and at a clear gap.
export function segment(lines, { oneLine = false, section = "" } = {}) {
  const kinds = lines.map(kindOf);
  const gaps = lines.map((l) => l.gap).filter((g) => g > 0.8 && g < 3);
  const normal = median(gaps) || 1.4;
  // When each entry's first line carries its date, the entries start at their dates; the lines under
  // a header that already says its title and employer are the description, bullet mark or not.
  const firstKind = kinds.find((k) => k.kind !== "tablehead" && k.kind !== "bullet" && k.kind !== "text");
  const dateLeads = !oneLine && (section === "experience" || section === "volunteering") && Boolean(firstKind) && hasDate(firstKind) && kinds.filter(hasDate).length >= 1;
  const entries = [];
  let cur = null;
  const open = () => {
    cur = { head: [], body: [], kinds: [], dated: false };
    entries.push(cur);
    return cur;
  };
  const short = (l) => l.text.length <= 70 && !/[.!?]$/.test(l.text);
  const lookDate = (i) => [1, 2].some((n) => lines[i + n] && hasDate(kinds[i + n]) && lines[i + n].text.length < 70);
  lines.forEach((l, i) => {
    const k = kinds[i];
    if (k.kind === "tablehead") return;
    if (k.kind === "bullet" || k.kind === "text") {
      (cur ?? open()).body.push(l);
      return;
    }
    const dated = hasDate(k);
    // The first line of a column that carries on from the one before.
    if (l.cont && cur && !dated && !lookDate(i)) {
      cur.body.push(l);
      return;
    }
    // A plain line indented under its header is the description, with or without a bullet mark.
    if (!dated && cur && cur.head.length && !l.logical && l.col === cur.head[0].col && l.page === cur.head[0].page && l.x > cur.head[0].x + 0.7 * (l.size || 10) && cur.head.every((h) => !h.logical) && cur.head[0].parts.length === 1 && !isDateOnly(cur.head[0].parts[0])) {
      cur.body.push(l);
      return;
    }
    const breakGap = !l.logical && l.gap > normal * 1.5 + 0.25;
    if (!cur) open();
    else if (dateLeads && !dated) {
      const need = splitPieces(headPieces(cur.head, cur.kinds).pieces, section).length < 2;
      if (need && !cur.body.length) {
        cur.head.push(l);
        cur.kinds.push(k);
      } else if (!cur.body.length && looksLikeLocation(l.text) && !cur.location && !breakGap) {
        cur.location = true;
        cur.head.push(l);
        cur.kinds.push(k);
      } else cur.body.push(l);
      return;
    } else if (cur.body.length) {
      if (dated || (short(l) && (lookDate(i) || breakGap || cur.body.every((b) => b.bullet)))) open();
      else {
        cur.body.push(l);
        return;
      }
    } else if (dated && cur.dated) open();
    else if (!dated && cur.head.length >= 1) {
      // A second line of a header (the company under the title) is welcome; so is a place after the dates.
      const words = cur.kinds.filter((x) => x.kind !== "date").length;
      if (oneLine) open();
      else if (words >= 2 && !(looksLikeLocation(l.text) && !cur.location && !breakGap)) open();
      else if (words >= 2) cur.location = true;
      else if (breakGap && cur.dated) open();
    }
    cur.head.push(l);
    cur.kinds.push(k);
    if (dated) cur.dated = true;
  });
  return entries.filter((e) => e.head.length || e.body.length);
}

// The pieces of the header that are not the date, in order, with the date found.
function headPieces(head, kinds) {
  const out = [];
  let found = null;
  head.forEach((l, li) => {
    l.parts.forEach((part, pi) => {
      let text = part;
      if (!found && kinds[li].found && kinds[li].at === pi) {
        found = kinds[li].found;
        text = withoutDate(part, found);
      }
      text = tidy(text);
      if (text) out.push(text);
    });
  });
  return { pieces: out, found };
}

const SPLIT = /\s+[|·•]\s+|\s+[–—-]\s+|\s+@\s+|\s+(?:at|bei|chez)\s+/i;
const SPLIT_SCHOOL = /\s+[|·•]\s+|\s+[–—-]\s+|\s+@\s+/;
const AT = /\s+(?:at|bei|chez)\s+/i;
// In a school line "at" is often part of a name ("University of Texas at Dallas"): it splits only
// between a course and a school.
function splitSchool(p) {
  return p.split(SPLIT_SCHOOL).flatMap((q) => {
    const m = AT.exec(q);
    if (!m) return [q];
    const a = q.slice(0, m.index);
    const b = q.slice(m.index + m[0].length);
    return (courseScore(a) && schoolScore(b)) || (schoolScore(a) && courseScore(b) && !schoolScore(b)) ? [a, b] : [q];
  });
}
function splitPieces(pieces, section) {
  let out = pieces.flatMap((p) => (section === "education" ? splitSchool(p) : p.split(SPLIT)).map(tidy).filter(Boolean));
  if (out.length === 1 && /, /.test(out[0]) && (!looksLikeLocation(out[0]) || (section === "education" && (schoolScore(out[0]) || courseScore(out[0]))))) {
    const at = out[0].indexOf(", ");
    const a = out[0].slice(0, at);
    const b = out[0].slice(at + 2);
    const work = ["experience", "volunteering", "custom"].includes(section);
    if ((work && (titleScore(a) > titleScore(b) || companyScore(b) > 0)) || (section === "education" && (schoolScore(a) || courseScore(a) || schoolScore(b) || courseScore(b))) || section === "certificates") out = [a, b];
  }
  return out;
}

const best = (items, score) => {
  let pick = null;
  let top = 0;
  for (const item of items) {
    const s = score(item);
    if (s > top) {
      top = s;
      pick = item;
    }
  }
  return pick;
};

// Which piece is the title and which the employer. Returns { a, b, rest, guessed }.
function work(pieces, companyFirst) {
  let items = pieces.map((text) => ({ text, loc: pieces.length >= 3 && looksLikeLocation(text) }));
  const rest = items.filter((i) => i.loc).map((i) => i.text);
  items = items.filter((i) => !i.loc);
  const a = best(items, (i) => titleScore(i.text)) ;
  const rem = items.filter((i) => i !== a);
  let b = best(rem, (i) => companyScore(i.text));
  let guessed = false;
  let title = a;
  let company = b;
  const free = () => items.filter((i) => i !== title && i !== company);
  if (!title && !company) {
    const [x, y] = free();
    title = companyFirst ? y : x;
    company = companyFirst ? x : y;
    guessed = items.length > 1;
  } else if (!title) title = free()[0] ?? null;
  else if (!company) {
    company = free()[0] ?? null;
    guessed = Boolean(company) && !companyScore(company.text);
    if (guessed && titleScore(company.text) === 0 && pieces.length === 2) guessed = false;
  }
  const extra = free().filter((i) => i !== title && i !== company).map((i) => i.text);
  return { a: title?.text ?? "", b: company?.text ?? "", rest: [...rest, ...extra], guessed };
}

const lines = (list) => list.map((l) => l.text).join("\n");
const rank = { high: 3, medium: 2, low: 1 };
const sureOf = (missing, guessed) => {
  const m = missing + (guessed ? 0.5 : 0);
  return m === 0 ? "high" : m <= 1 ? "medium" : "low";
};
export const worst = (list) => (list.length ? list.reduce((a, b) => (rank[b] < rank[a] ? b : a)) : "low");

const isUrl = (t) => classify(t)?.field === "portfolio" || /^https?:\/\//i.test(t);

// `section`: experience, volunteering, education, projects, certificates or custom.
// Returns { entries: [...], left: [{ text, where }] }.
export function parseEntries(block, section, { companyFirst = false } = {}) {
  const out = [];
  const left = [];
  for (const e of segment(block, { oneLine: section === "projects" || section === "certificates", section })) {
    const { pieces: raw, found } = headPieces(e.head, e.kinds);
    const pieces = splitPieces(raw, section);
    const body = lines(e.body);
    const unread = [];
    let fields;
    let sure;
    let label = pieces[0] ?? "";
    if (section === "experience" || section === "volunteering") {
      const w = work(pieces, companyFirst);
      const keys = section === "experience" ? ["postname", "company"] : ["role", "org"];
      fields = { [keys[0]]: w.a, [keys[1]]: w.b, from: found?.from ?? "", to: found?.to ?? "", [section === "experience" ? "expdesc" : "desc"]: body };
      for (const k of [...keys, "from"]) if (!fields[k]) unread.push(k);
      if (found && !found.to) unread.push("to");
      sure = sureOf(unread.filter((k) => k !== "to").length, w.guessed);
      for (const t of w.rest) left.push({ text: t, where: `${section === "experience" ? "Experience" : "Volunteering"}: ${label}` });
    } else if (section === "education") {
      const items = pieces;
      const school = best(items, (p) => (schoolScore(p) && !courseScore(p) ? 2 : schoolScore(p)));
      const course = best(items.filter((p) => p !== school), courseScore);
      const free = items.filter((p) => p !== school && p !== course);
      const s = school ?? free.shift() ?? "";
      const c = course ?? free.shift() ?? "";
      fields = { school: s, course: c, from: found?.from ?? "", to: found?.to ?? "", ach: [...free, ...(body ? [body] : [])].join("\n") };
      for (const k of ["school", "course"]) if (!fields[k]) unread.push(k);
      if (!found) unread.push("from", "to");
      else if (!found.to) unread.push("to");
      sure = sureOf(unread.filter((k) => ["school", "course"].includes(k)).length, !school && !course && items.length > 1);
      label = s;
    } else if (section === "projects") {
      const link = pieces.find((p, i) => i > 0 && isUrl(p)) ?? "";
      const tech = pieces.find((p, i) => i > 0 && p !== link && /^(?:tech(?:nolog(?:y|ies|ien|ías|ies))?|stack|built with|tools|tecnolog\w+|technologien)\s*[:\-]/i.test(p)) ?? "";
      const name = pieces[0] ?? "";
      const rest = pieces.slice(1).filter((p) => p !== link && p !== tech);
      fields = { name, link, tech, desc: [...rest, ...(body ? [body] : [])].join("\n") };
      if (!name) unread.push("name");
      sure = sureOf(unread.length, false);
    } else if (section === "certificates") {
      const link = pieces.find((p, i) => i > 0 && isUrl(p)) ?? "";
      const name = pieces[0] ?? "";
      const rest = pieces.slice(1).filter((p) => p !== link);
      fields = { name, link, certified: found?.raw ?? "", desc: [...rest, ...(body ? [body] : [])].join("\n") };
      if (!name) unread.push("name");
      sure = sureOf(unread.length, false);
    } else {
      const w = work(pieces, true);
      fields = { title: pieces[0] ?? "", subtitle: pieces[1] ?? "", from: found?.from ?? "", to: found?.to ?? "", desc: [...pieces.slice(2), ...(body ? [body] : [])].join("\n") };
      void w;
      if (!fields.title) unread.push("title");
      sure = sureOf(unread.length, false);
    }
    out.push({ fields, sure, unread });
  }
  return { entries: out, left };
}
