// Reviewing an agent's changes: what changed between the resume before an
// agent's edit and the resume now, one change per field, entry, bullet, tag
// or setting, each with a key, a plain label and a way to put the earlier
// value back for that one change only (`revertChange`).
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

// ---- undo one change ----

const get = (obj, path) => path.reduce((o, k) => (o == null ? o : isCustom(String(k)) && Array.isArray(o) ? o.find((c) => c.id === k) : o[k]), obj);

// Copies the containers along `path` and calls `fn` on the copy at its end.
function update(resume, path, fn) {
  const root = clone(resume);
  fn(get(root, path), root);
  return root;
}

function setAt(resume, path, value) {
  const parent = path.slice(0, -1);
  const last = path[path.length - 1];
  return update(resume, parent, (o) => {
    if (value === undefined) delete o[last];
    else o[last] = clone(value);
  });
}

// `resume` with `change` taken back: the earlier value for that one field,
// bullet, entry, tag or setting, and nothing else.
export function revertChange(resume, change) {
  const { path } = change;
  if (change.line !== undefined) {
    const current = lines(get(resume, path) ?? "");
    if (change.kind === "added") current.splice(change.line, 1);
    else if (change.kind === "removed") current.splice(Math.min(change.line, current.length), 0, change.before);
    else current[change.line] = change.before;
    return setAt(resume, path, current.join("\n"));
  }
  if (change.tag !== undefined) {
    return update(resume, path, (list, root) => {
      const s = path[0];
      root[s] = change.kind === "added" ? list.filter((t) => t !== change.tag) : list.includes(change.tag) ? list : [...list, change.tag];
    });
  }
  if (change.index !== undefined) {
    // A whole entry, earlier role or custom section that was added or removed.
    return update(resume, path.slice(0, -1), (o) => {
      const k = path[path.length - 1];
      const list = o[k] ?? [];
      if (change.kind === "added") {
        const at = change.id ? list.findIndex((c) => c.id === change.id) : change.index;
        if (at >= 0) list.splice(at, 1);
      } else list.splice(Math.min(change.index, list.length), 0, clone(change.before));
      if (k === "roles" && !list.length) delete o.roles;
      else o[k] = list;
    });
  }
  if (change.id !== undefined && path[0] === "sections") {
    return update(resume, path, (list, root) => {
      const without = list.filter((id) => id !== change.id);
      root.sections[path[1]] = change.before ? [...without, change.id] : without;
    });
  }
  if (path[0] === "sections" && path[1] === "order") return setAt(resume, path, change.before === "mode default" ? null : change.before);
  return setAt(resume, path, change.before === undefined && path[0] !== "theme" ? "" : change.before);
}

// Undo all: the changes not kept, taken back last first so earlier line and
// entry positions stay right.
export function revertAll(resume, changes) {
  return [...changes].reverse().reduce(revertChange, resume);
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
