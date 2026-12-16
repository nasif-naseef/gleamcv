import { fold } from "./fold.js";

// Dates as people write them, in seven languages. A match never changes what
// was written: `from` and `to` are the text as it stood, and `start`/`end` say where it was
// so the caller can take it out of a line and keep the rest.
const MONTHS = new Set(
  `january february march april may june july august september october november december jan feb mar apr jun jul aug sep sept oct nov dec
   januar februar marz mai juni juli oktober dezember jänner janner mär okt dez
   janvier fevrier mars avril juin juillet aout septembre octobre novembre decembre janv fevr fev avr juil
   enero febrero marzo abril mayo junio julio agosto septiembre setiembre octubre noviembre diciembre ene abr ago set dic
   janeiro fevereiro marco maio junho julho setembro outubro dezembro out
   januari februari maart mei augustus mrt
   gennaio febbraio aprile maggio giugno luglio settembre ottobre dicembre gen mag giu lug ago ott
   summer winter spring fall autumn sommer herbst fruhling printemps ete automne hiver verano otono invierno primavera outono inverno verao zomer herfst lente estate autunno inverno`.split(/\s+/)
);
const PRESENT = [
  "present", "current", "currently", "now", "today", "ongoing", "to date", "date",
  "heute", "aktuell", "jetzt", "gegenwart", "laufend",
  "aujourdhui", "aujourd hui", "present", "actuel", "actuellement", "en cours", "a ce jour",
  "actualidad", "actualmente", "presente", "hoy", "la actualidad", "en curso", "la fecha",
  "atual", "atualmente", "o momento", "momento", "hoje", "em curso",
  "heden", "nu", "momenteel", "lopend",
  "oggi", "attuale", "attualmente", "in corso", "ad oggi",
].sort((a, b) => b.length - a.length);
const SINCE = /(?:^|[^a-z])(?:since|from|seit|ab|depuis|desde|dal|dall|sinds|vanaf|a partir de|a partir do)\s*$/;
const BETWEEN = /^\s*(?:-|–|—|‑|‒|to|until|till|through|thru|bis|a|à|au|al|ate|tot|fino a|fino al|hasta|\/|~)?\s*$/;
const DURATION = /^\s*[(\[]\s*(?:\d+\s*(?:years?|yrs?|y|mos?|months?|jahre?n?|monate?n?|ans?|mois|anos?|anni?|mesi|meses|jaar|jaren|maanden?|maand|j|m)\b\.?,?\s*(?:und|et|and|y|e|en)?\s*)+[)\]]/;

const TOKEN = new RegExp(
  [
    `(?<present>(?<![\\p{L}])(?:${PRESENT.map((p) => p.replace(/ /g, "\\s+").replace(/aujourd\\s\+hui|aujourd hui/, "aujourd[’' ]?hui")).join("|")})(?![\\p{L}]))`,
    "(?<monthyear>(?<![\\p{L}\\d])[\\p{L}]{3,10}\\.?,?\\s+(?:(?:de|del|of|von|im)\\s+)?(?:19|20)\\d{2}(?!\\d))",
    "(?<dmy>(?<!\\d)\\d{1,2}[./]\\d{1,2}[./](?:19|20)\\d{2}(?!\\d))",
    "(?<my>(?<![\\d/.])\\d{1,2}\\s?[/.-]\\s?(?:19|20)\\d{2}(?!\\d))",
    "(?<ym>(?<!\\d)(?:19|20)\\d{2}\\s?[/.-]\\s?\\d{1,2}(?![\\d]))",
    "(?<year>(?<![\\d/.-])(?:19|20)\\d{2}(?![\\d]))",
  ].join("|"),
  "giu"
);

function tokens(text) {
  const folded = fold(text);
  const out = [];
  TOKEN.lastIndex = 0;
  let m;
  while ((m = TOKEN.exec(folded))) {
    const g = m.groups;
    const raw = text.slice(m.index, m.index + m[0].length);
    let ok = true;
    let kind = "date";
    if (g.present) kind = "present";
    else if (g.monthyear) {
      const word = m[0].match(/^[a-z]+/)?.[0];
      // "Sept." and "Sep" both fold to a known month; anything else ("Marketing 2019") is not one.
      ok = MONTHS.has(word);
    } else if (g.my) ok = Number(m[0].match(/^\d{1,2}/)[0]) >= 1 && Number(m[0].match(/^\d{1,2}/)[0]) <= 12;
    else if (g.ym) ok = Number(m[0].match(/(\d{1,2})$/)[1]) >= 1 && Number(m[0].match(/(\d{1,2})$/)[1]) <= 12;
    else if (g.dmy) {
      const [a, b] = m[0].split(/[./]/).map(Number);
      ok = (a >= 1 && a <= 31 && b >= 1 && b <= 12) || (b >= 1 && b <= 31 && a >= 1 && a <= 12);
    }
    if (!ok) {
      TOKEN.lastIndex = m.index + 1;
      continue;
    }
    out.push({ start: m.index, end: m.index + m[0].length, text: raw.trim(), kind });
  }
  return { out, folded };
}

// The first date range in `text` ("Apr 2022 - Present", "2014 – 2017", "03/2019 bis 08/2021",
// "seit 2021"), or a lone date. Returns { from, to, start, end, kind } or null.
// kind: "range" (two dates), "since" (a start only, written as a start), "single" (one date alone).
export function findDates(text) {
  const { out, folded } = tokens(text);
  for (let i = 0; i < out.length; i++) {
    const a = out[i];
    if (a.kind === "present") continue;
    const b = out[i + 1];
    if (b && BETWEEN.test(folded.slice(a.end, b.start))) {
      let end = b.end;
      const dur = DURATION.exec(folded.slice(end));
      if (dur) end += dur[0].length;
      return { from: a.text, to: b.text, start: a.start, end, kind: "range", raw: text.slice(a.start, b.end).trim() };
    }
    // "2019 -" with the end left open, or "since 2019"
    const after = folded.slice(a.end);
    const since = SINCE.exec(folded.slice(0, a.start));
    if (since) return { from: a.text, to: "", start: a.start - since[0].replace(/^[^a-z]/, "").length, end: a.end, kind: "since", raw: a.text };
    const open = /^\s*[-–—]\s*$/.exec(after);
    if (open) return { from: a.text, to: "", start: a.start, end: a.end + open[0].length, kind: "since", raw: a.text };
    return { from: a.text, to: "", start: a.start, end: a.end, kind: "single", raw: a.text };
  }
  return null;
}

// What is left of a line once the date is taken out, with the separators that held it gone.
export function withoutDate(text, found) {
  const left = text.slice(0, found.start);
  const right = text.slice(found.end);
  return tidy(`${left} ${right}`.replace(/[(\[]\s*[)\]]/g, " "));
}

export const tidy = (text) =>
  text
    .replace(/[(\[]\s*[)\]]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s|·•,;:–—\-(\[/]+|[\s|·•,;:–—\-)\]/]+$/g, (m) => (/[)\]]/.test(m) && !/[(\[]/.test(m) ? m : ""))
    .replace(/[(\[]$/, "")
    .replace(/^[)\]]/, "")
    .trim();

// True when a line says nothing but dates.
export function isDateOnly(text) {
  const found = findDates(text);
  return Boolean(found) && withoutDate(text, found).replace(/[\s|·•,;:–—\-()/]+/g, "") === "";
}
