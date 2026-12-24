// Reviewing an agent's changes: what changed between the resume before an
// agent's edit and the resume now, one change per field, entry, bullet, tag
// or setting, each with a key and a plain label. Putting the earlier value
// back for one change only is in revert.js (`revertChange`), which loads
// with the review screen, not with the editor.
//
// Entries are matched by position (resumes carry no entry ids), custom
// sections by their id, bullets (the lines of a description) by line number,
// tags by text. Pure: no storage, no React.

import { ENTRY_SECTIONS, LETTER_FIELDS, TAG_SECTIONS, isCustom } from "./model";

const TITLES = {
  info: "About you",
  experience: "Experience",
  education: "Education",
  projects: "Projects",
  certificates: "Certificates",
  languages: "Languages",
  volunteering: "Volunteering",
  references: "References",
  skills: "Skills",
  achievements: "Achievements",
  interests: "Interests",
  letter: "Cover letter",
};

const FIELD_LABELS = {
  photourl: "photo", name: "name", subtitle: "headline", userdesc: "summary", email: "email", contact: "phone",
  address: "location", github: "GitHub", linkedin: "LinkedIn", portfolio: "website",
  postname: "job title", company: "company", from: "start", to: "end", school: "school", course: "course",
  link: "link", tech: "tools", certified: "issuer", level: "level", role: "role", org: "organisation",
  relation: "relation", phone: "phone", title: "title",
  date: "date", recipient: "recipient", greeting: "greeting", body: "body", closing: "closing",
};

// Multiline fields that print as bullets: compared line by line.
const LINE_FIELDS = new Set(["expdesc", "ach", "desc"]);
// What names an entry in a label, in order of preference.
const NAME_KEYS = ["company", "school", "name", "org", "title", "role", "postname"];

const SEP = " › ";
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const lines = (text) => (text ? text.split("\n") : []);
const plain = (text) => String(text ?? "").replace(/[*[\]]|\(https?:[^)]*\)/g, "").trim();

const sectionTitle = (resume, id) => (isCustom(id) ? plain(resume.custom.find((c) => c.id === id)?.title) || "Custom section" : TITLES[id] ?? id);
const entryName = (entry, index) => {
  const key = NAME_KEYS.find((k) => plain(entry?.[k]));
  return key ? plain(entry[key]) : `entry ${index + 1}`;
};

// ---- the diff ----

function scalar(out, path, label, before, after) {
  if (same(before, after)) return;
  const kind = before === undefined || before === "" ? "added" : after === undefined || after === "" ? "removed" : "changed";
  out.push({ key: path.join("."), kind, label, path, before: clone(before), after: clone(after) });
}

function textField(out, path, label, field, before = "", after = "") {
  if (before === after) return;
  if (!LINE_FIELDS.has(field)) return scalar(out, path, `${label}${SEP}${FIELD_LABELS[field] ?? field}`, before, after);
  const a = lines(before);
  const b = lines(after);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i] === b[i]) continue;
    const kind = a[i] === undefined ? "added" : b[i] === undefined ? "removed" : "changed";
    out.push({ key: `${path.join(".")}#${i}`, kind, label: `${label}${SEP}bullet ${i + 1}`, path, line: i, before: a[i], after: b[i] });
  }
}

function entryFields(out, path, label, before, after) {
  const keys = [...new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})])].filter((k) => k !== "roles");
  for (const k of keys) textField(out, [...path, k], label, k, before?.[k], after?.[k]);
  const ra = before?.roles ?? [];
  const rb = after?.roles ?? [];
  for (let r = 0; r < Math.max(ra.length, rb.length); r++) {
    const rl = `${label}${SEP}earlier role ${r + 1}`;
    if (!ra[r] || !rb[r]) {
      out.push({ key: [...path, "roles", r].join("."), kind: ra[r] ? "removed" : "added", label: rl, path: [...path, "roles"], index: r, before: clone(ra[r]), after: clone(rb[r]) });
    } else entryFields(out, [...path, "roles", r], rl, ra[r], rb[r]);
  }
}

function entryList(out, path, title, before, after) {
  for (let i = 0; i < Math.max(before.length, after.length); i++) {
    const label = `${title}${SEP}${entryName(before[i] ?? after[i], i)}`;
    if (!before[i] || !after[i]) {
      out.push({ key: [...path, i].join("."), kind: before[i] ? "removed" : "added", label, path, index: i, before: clone(before[i]), after: clone(after[i]) });
    } else entryFields(out, [...path, i], label, before[i], after[i]);
  }
}

// Every change from `before` to `after`, in the order the editor shows them.
export function diffResumes(before, after) {
  const out = [];
  if (before.mode !== after.mode) scalar(out, ["mode"], "Audience mode", before.mode, after.mode);
  for (const k of Object.keys(after.info)) textField(out, ["info", k], TITLES.info, k, before.info?.[k], after.info[k]);
  for (const s of ENTRY_SECTIONS) entryList(out, [s], TITLES[s], before[s] ?? [], after[s] ?? []);
  for (const s of TAG_SECTIONS) {
    const a = before[s] ?? [];
    const b = after[s] ?? [];
    for (const tag of b) if (!a.includes(tag)) out.push({ key: `${s}+${tag}`, kind: "added", label: `${TITLES[s]}${SEP}${plain(tag)}`, path: [s], tag });
    for (const tag of a) if (!b.includes(tag)) out.push({ key: `${s}-${tag}`, kind: "removed", label: `${TITLES[s]}${SEP}${plain(tag)}`, path: [s], tag });
  }
  const ids = [...new Set([...before.custom.map((c) => c.id), ...after.custom.map((c) => c.id)])];
  for (const id of ids) {
    const at = before.custom.findIndex((c) => c.id === id);
    const bt = after.custom.findIndex((c) => c.id === id);
    const a = before.custom[at];
    const b = after.custom[bt];
    if (!a || !b) {
      out.push({ key: `custom.${id}`, kind: a ? "removed" : "added", label: sectionTitle(a ? before : after, id), path: ["custom"], id, index: a ? at : bt, before: clone(a), after: clone(b) });
      continue;
    }
    const title = sectionTitle(after, id);
    if (a.title !== b.title) scalar(out, ["custom", id, "title"], `${title}${SEP}section title`, a.title, b.title);
    entryList(out, ["custom", id, "entries"], title, a.entries, b.entries);
  }
  for (const k of LETTER_FIELDS) textField(out, ["letter", k], TITLES.letter, k, before.letter?.[k], after.letter?.[k]);
  // Arrangement: the order as one change, then each section shown or hidden.
  const sa = before.sections;
  const sb = after.sections;
  if (!same(sa.order, sb.order)) scalar(out, ["sections", "order"], "Section order", sa.order ?? "mode default", sb.order ?? "mode default");
  for (const [list, word] of [["hidden", "hidden"], ["added", "added"], ["newPage", "starts a new page"]]) {
    for (const id of new Set([...sa[list], ...sb[list]])) {
      const was = sa[list].includes(id);
      if (was === sb[list].includes(id)) continue;
      out.push({ key: `sections.${list}.${id}`, kind: "changed", label: `${sectionTitle(after, id)}${SEP}${was ? `no longer ${word}` : word}`, path: ["sections", list], id, before: was, after: !was });
    }
  }
  for (const k of new Set([...Object.keys(before.theme), ...Object.keys(after.theme)])) {
    scalar(out, ["theme", k], `Look${SEP}${k}`, before.theme[k], after.theme[k]);
  }
  for (const c of out) c.text = `${c.label} ${c.kind}`;
  return out;
}

// For highlighting in the editor: "info.name", "experience.0" and so on.
export function changedPlaces(changes) {
  const places = new Set();
  for (const c of changes) {
    const p = c.path.map(String);
    for (let i = 1; i <= p.length; i++) places.add(p.slice(0, i).join("."));
    if (c.index !== undefined) places.add([...p, c.index].join("."));
  }
  return places;
}
