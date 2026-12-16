// A workspace: the folder where an agent keeps one person's resumes and job
// applications, so it can make, curate and track them across sessions.
//
//   resume.json                    the master resume (any name ending .json)
//   resume.<company>-<role>.json   tailored copies, made with tailorResume
//   applications.json              the tracker, in the editor's file format
//   .shortlist/workspace.json      where each copy came from, and version notes
//   .shortlist/history/<file>/     every earlier version of each resume file
//
// Every write goes through the web app's normaliser (the editor would read the
// file the same way) and keeps the version it replaces, so an agent's edit can
// always be undone. Paths come from agents, which may be reading text other
// people wrote, so a write never leaves the workspace or touches anything but
// resume files, applications.json and .shortlist/.
import { copyFile, mkdir, readdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import { extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import {
  APPLICATIONS_FORMAT,
  BACKUP_FORMAT,
  INTERVIEW_KINDS,
  STATUSES,
  STYLE_KEYS,
  TEMPLATES,
  LOOKS,
  applicationsFile,
  followUpDue,
  normalizeJobs,
  MODE_TEMPLATES,
} from "../dist/model.js";
import { changes, parseResumeText } from "./resume-file.js";
import { resolveReal } from "./guard.js";

export class WorkspaceError extends Error {}

const META_DIR = ".shortlist";
const APPLICATIONS = "applications.json";
const FOLLOW_UP_DAYS = 10;
const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const day = (now) => now.toISOString().slice(0, 10);
const stamp = (now) => now.toISOString().replace(/[:.]/g, "-");

// A resume file's path inside the workspace, checked.
function resumePath(dir, file) {
  const name = String(file ?? "");
  if (!name || isAbsolute(name)) throw new WorkspaceError(`"${name}": give a file name inside the workspace, like resume.json.`);
  const full = resolve(dir, name);
  const rel = relative(resolve(dir), full);
  if (!rel || rel.startsWith("..") || isAbsolute(rel)) throw new WorkspaceError(`"${name}" isn't inside the workspace.`);
  if (rel.split(sep)[0] === META_DIR) throw new WorkspaceError(`"${name}": the .shortlist folder is Shortlist's own; save resumes next to it.`);
  if (!rel.toLowerCase().endsWith(".json")) throw new WorkspaceError(`"${name}": resume files end in .json.`);
  if (rel.toLowerCase() === APPLICATIONS) throw new WorkspaceError(`"${name}" is the applications tracker; use track_application for it.`);
  return { full, rel: rel.split(sep).join("/") };
}

// A symlink inside the workspace that points outside it is not inside it.
async function assertReal(dir, full, name) {
  const root = await resolveReal(dir);
  const real = await resolveReal(full);
  const rel = relative(root, real);
  if (rel.startsWith("..") || isAbsolute(rel)) throw new WorkspaceError(`"${name}" leads outside the workspace (a link?), so it can't be used.`);
}

// A path inside .shortlist, checked: if .shortlist (or a folder in it) is a link
// that leads out of the workspace, nothing is read or written through it.
async function metaPath(dir, ...parts) {
  const root = await resolveReal(dir);
  const meta = join(root, META_DIR);
  const path = join(dir, META_DIR, ...parts);
  const real = await resolveReal(path);
  const rel = relative(meta, real);
  if ((await resolveReal(join(dir, META_DIR))) !== meta || rel.startsWith("..") || isAbsolute(rel)) {
    throw new WorkspaceError("The .shortlist folder (or a folder in it) is a link that leads outside the workspace, so versions can't be kept there. Replace it with a real folder.");
  }
  return path;
}

// One change at a time per workspace folder in this process: two calls that
// overlap would otherwise read the same index and each lose the other's version.
const locks = new Map();
function withLock(dir, fn) {
  const key = resolve(dir);
  const run = (locks.get(key) ?? Promise.resolve()).then(fn);
  const tail = run.catch(() => {});
  locks.set(key, tail);
  tail.then(() => {
    if (locks.get(key) === tail) locks.delete(key);
  });
  return run;
}

// Writes `content` (or copies `from`) as a new history file named by time,
// moving to the next millisecond when that name is taken. Returns the version id.
async function writeHistory(history, ext, now, { content, from }) {
  await mkdir(history, { recursive: true });
  for (let at = now.getTime(); ; at += 1) {
    const version = stamp(new Date(at));
    const target = join(history, `${version}${ext}`);
    try {
      if (from) await copyFile(from, target, 1); // COPYFILE_EXCL
      else await writeFile(target, content, { flag: "wx" });
      return version;
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
    }
  }
}

async function readText(path) {
  try {
    return await readFile(path, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

async function writeAtomic(path, text) {
  const tmp = `${path}.${process.pid}.tmp`;
  await writeFile(tmp, text);
  await rename(tmp, path);
}

// ---- the index: lineage and version notes ----

async function loadIndex(dir) {
  const text = await readText(await metaPath(dir, "workspace.json"));
  let data = null;
  try {
    data = text && JSON.parse(text);
  } catch {
    // A broken index loses only notes and lineage, never a resume: start over.
  }
  return {
    format: "shortlist-workspace",
    version: 1,
    resumes: isObject(data?.resumes) ? data.resumes : {},
    versions: isObject(data?.versions) ? data.versions : {},
  };
}

async function saveIndex(dir, index) {
  const path = await metaPath(dir, "workspace.json");
  await mkdir(join(dir, META_DIR), { recursive: true });
  await writeAtomic(path, JSON.stringify(index, null, 2) + "\n");
}

// ---- resumes ----

const backupText = (name, resume, now) =>
  JSON.stringify({ format: BACKUP_FORMAT, version: 1, exportedAt: now.toISOString(), name, resume }, null, 2) + "\n";

function parse(text, label) {
  try {
    return parseResumeText(text);
  } catch (error) {
    throw new WorkspaceError(`${label}: ${error.message}`);
  }
}

// Keeps the current text of a workspace resume file as an earlier version
// (before something overwrites it). Returns the version id, or null when the
// file doesn't exist yet.
export const keepVersion = (dir, file, options) => withLock(dir, () => keepVersionNow(dir, file, options));

async function keepVersionNow(dir, file, { note = "", now = new Date() } = {}) {
  const { full, rel } = resumePath(dir, file);
  await assertReal(dir, full, rel);
  const previous = await readText(full);
  if (previous === null) return null;
  const history = await metaPath(dir, "history", rel);
  const index = await loadIndex(dir);
  const version = await writeHistory(history, ".json", now, { content: previous });
  index.versions[rel] = [{ version, note: String(note) }, ...(index.versions[rel] ?? [])];
  await saveIndex(dir, index);
  return version;
}

// Keeps an existing file of any kind (a PDF, a Word file, someone's own JSON
// Resume file) as an earlier version before an export overwrites it. `root` is
// the folder that holds it (the resume folder or the output folder).
export function keepFile(root, full, { note = "", now = new Date() } = {}) {
  return withLock(root, async () => {
    let info;
    try {
      info = await stat(full);
    } catch (error) {
      if (error.code === "ENOENT") return null;
      throw error;
    }
    if (!info.isFile()) return null;
    const rel = relative(await resolveReal(root), await resolveReal(full)).split(sep).join("/");
    const history = await metaPath(root, "history", rel);
    const index = await loadIndex(root);
    const version = await writeHistory(history, extname(rel), now, { from: full });
    index.versions[rel] = [{ version, note: String(note) }, ...(index.versions[rel] ?? [])];
    await saveIndex(root, index);
    return version;
  });
}

// A resume file's full path in the workspace, checked (for tools that rewrite a file in place).
export async function workspaceFile(dir, file) {
  const found = resumePath(dir, file);
  await assertReal(dir, found.full, found.rel);
  return found;
}

// Saves a resume (or a backup object) to `file`. The version it replaces is
// kept in .shortlist/history with `note`, which says what this save changed.
// Returns what the app's normaliser dropped or changed, which an agent should
// read: a value in that list did not stick.
export const saveResume = (dir, file, resume, options) => withLock(dir, () => saveResumeNow(dir, file, resume, options));

async function saveResumeNow(dir, file, resume, { name, note = "", now = new Date() } = {}) {
  const { full, rel } = resumePath(dir, file);
  await assertReal(dir, full, rel);
  const parsed = parse(JSON.stringify(resume ?? null), rel);
  const previous = await readText(full);
  const version = await keepVersionNow(dir, rel, { note, now });
  const keepName = name ?? (parsed.name || (previous !== null ? safeName(previous) : ""));
  await writeAtomic(full, backupText(keepName, parsed.resume, now));
  return { file: rel, person: parsed.resume.info.name, mode: parsed.resume.mode, version, ...splitLook(parsed.raw, parsed.resume) };
}

// Each template has its own look (colours, font, spacing): when the template
// changed, Shortlist put on the new template's look and kept the old one's
// fields for it. Those moves are reported apart, as `look`, so `changes`
// stays the list of values that didn't stick.
const LOOK_PATHS = new Set([...STYLE_KEYS.map((k) => `theme.${k}`), "theme.styledFor"]);
function splitLook(raw, resume) {
  const all = changes(raw, resume);
  if (!all.some((c) => c.path === "theme.styledFor")) return { changes: all };
  const moved = all.filter((c) => LOOK_PATHS.has(c.path) || c.path.startsWith("theme.styles"));
  return {
    changes: all.filter((c) => !moved.includes(c)),
    look: { template: resume.theme.styledFor, note: "The new template brought its own look; your fields for the old template are kept with it.", fields: moved.filter((c) => c.path !== "theme.styledFor").map((c) => c.path) },
  };
}

function safeName(text) {
  try {
    return parseResumeText(text).name;
  } catch {
    return "";
  }
}

async function load(dir, file) {
  const { full, rel } = resumePath(dir, file);
  await assertReal(dir, full, rel);
  const text = await readText(full);
  if (text === null) throw new WorkspaceError(`No resume file "${rel}" in the workspace.`);
  return { rel, ...parse(text, rel) };
}

// ---- patches ----

const FORBIDDEN = new Set(["__proto__", "constructor", "prototype"]);

function tokens(path) {
  const parts = [];
  for (const piece of String(path).split(".")) {
    const m = piece.match(/^([^[\]]*)((?:\[\d+\])*)$/);
    if (!m) throw new WorkspaceError(`Bad path "${path}".`);
    if (m[1]) parts.push(m[1]);
    for (const [, n] of m[2].matchAll(/\[(\d+)\]/g)) parts.push(Number(n));
  }
  if (!parts.length || parts.some((p) => FORBIDDEN.has(p))) throw new WorkspaceError(`Bad path "${path}".`);
  return parts;
}

function walk(root, parts, path) {
  let node = root;
  for (const key of parts) {
    const ok = typeof key === "number" ? Array.isArray(node) && key < node.length : isObject(node) && Object.hasOwn(node, key);
    if (!ok) throw new WorkspaceError(`"${path}" doesn't exist in the resume.`);
    node = node[key];
  }
  return node;
}

function applyOp(resume, op) {
  if (!isObject(op)) throw new WorkspaceError("Each operation is an object: {op, path, value}.");
  const parts = tokens(op.path);
  const last = parts.at(-1);
  if (op.op === "set") {
    const parent = walk(resume, parts.slice(0, -1), op.path);
    if (typeof last === "number" ? !(Array.isArray(parent) && last < parent.length) : !isObject(parent)) {
      throw new WorkspaceError(`"${op.path}" doesn't exist in the resume.`);
    }
    parent[last] = structuredClone(op.value);
  } else if (op.op === "insert") {
    const list = walk(resume, parts, op.path);
    if (!Array.isArray(list)) throw new WorkspaceError(`"${op.path}" isn't a list.`);
    const at = op.index ?? list.length;
    if (!Number.isInteger(at) || at < 0 || at > list.length) throw new WorkspaceError(`index ${op.index} is outside "${op.path}".`);
    list.splice(at, 0, structuredClone(op.value));
  } else if (op.op === "remove") {
    const parent = walk(resume, parts.slice(0, -1), op.path);
    walk(parent, [last], op.path);
    if (Array.isArray(parent)) parent.splice(last, 1);
    else delete parent[last];
  } else {
    throw new WorkspaceError(`Unknown op "${op.op}": use set, insert or remove.`);
  }
}

// Applies operations ({op: "set"|"insert"|"remove", path: "experience[0].postname", value, index})
// to a resume file, all or none, then saves it with the old version kept.
export function patchResume(dir, file, ops, { note = "", now = new Date() } = {}) {
  if (!Array.isArray(ops) || !ops.length) throw new WorkspaceError("Give a list of operations.");
  return withLock(dir, async () => {
    const { rel, resume, name } = await load(dir, file);
    const draft = structuredClone(resume);
    for (const op of ops) applyOp(draft, op);
    return saveResumeNow(dir, rel, draft, { name, note: note || describeOps(ops), now });
  });
}

const describeOps = (ops) => ops.map((o) => `${o.op} ${o.path}`).join(", ");

// ---- versions ----

export async function listVersions(dir, file) {
  const { rel } = resumePath(dir, file);
  const index = await loadIndex(dir);
  const found = [];
  for (const { version, note } of index.versions[rel] ?? []) {
    const text = await readText(await metaPath(dir, "history", rel, `${version}.json`));
    if (text === null) continue;
    let person = "";
    try {
      person = parseResumeText(text).resume.info.name;
    } catch {
      // An unreadable old version is still listed, without a name.
    }
    found.push({ version, person, note });
  }
  return found;
}

// Puts an earlier version back. The current one is kept as a version too.
export function restoreVersion(dir, file, version, { now = new Date() } = {}) {
  return withLock(dir, async () => {
    const { rel } = resumePath(dir, file);
    if (!/^[\dT-]+Z$/.test(String(version))) throw new WorkspaceError(`Unknown version "${version}".`);
    const text = await readText(await metaPath(dir, "history", rel, `${version}.json`));
    if (text === null) throw new WorkspaceError(`No version "${version}" of ${rel}.`);
    const old = parse(text, `${rel} (${version})`);
    return saveResumeNow(dir, rel, old.resume, { name: old.name, note: `restored ${version}`, now });
  });
}

// ---- tailored copies ----

// Letters of any script stay (a company written in Arabic, Chinese or Cyrillic names its file);
// accents on Latin letters go, and a few letters that don't decompose are spelled out.
const SPELLED = { ß: "ss", ø: "o", ł: "l", æ: "ae", œ: "oe", đ: "d", ð: "d", þ: "th", ı: "i" };
const slug = (s) =>
  [
    ...String(s ?? "")
      .normalize("NFKD")
      .replace(/(\p{Script=Latin})\p{M}+/gu, "$1")
      .toLowerCase()
      .replace(/[ßøłæœđðþı]/g, (c) => SPELLED[c])
      .normalize("NFC")
      .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
      .replace(/^-|-$/g, ""),
  ]
    .slice(0, 40)
    .join("")
    .replace(/-$/, "");

// Copies a resume for one job, as resume.<company>-<role>.json (or `file`),
// and records which resume it came from and the job it is for. The master is
// never changed: tailor the copy.
export const tailorResume = (dir, input, options) => withLock(dir, () => tailorResumeNow(dir, input, options));

async function tailorResumeNow(dir, { from, company, role, link = "", file } = {}, { now = new Date() } = {}) {
  if (!String(company ?? "").trim()) throw new WorkspaceError("Give the company the copy is for.");
  const source = await load(dir, from);
  // A name made only of marks and symbols has no letters to build a file name from: ask for one.
  const made = [slug(company), slug(role)].filter(Boolean).join("-");
  if (!file && !made) throw new WorkspaceError("The company has no letters to name the file from. Give the file option, like resume.acme.json.");
  const target = file ?? `resume.${made}.json`;
  const { full, rel } = resumePath(dir, target);
  await assertReal(dir, full, rel);
  if ((await readText(full)) !== null) throw new WorkspaceError(`${rel} already exists; patch it, or give another file name.`);
  const name = [company, role].filter(Boolean).join(", ");
  await writeAtomic(full, backupText(name, source.resume, now));
  const index = await loadIndex(dir);
  index.resumes[rel] = { basedOn: source.rel, job: { company: String(company), role: String(role ?? ""), link: String(link) }, created: day(now) };
  await saveIndex(dir, index);
  return { file: rel, basedOn: source.rel, name };
}

// ---- applications ----

async function loadApplications(dir) {
  const text = await readText(join(dir, APPLICATIONS));
  if (text === null) return [];
  let data;
  try {
    data = JSON.parse(text.replace(/^﻿/, ""));
  } catch {
    throw new WorkspaceError(`${APPLICATIONS} isn't valid JSON; fix or move it before tracking more.`);
  }
  const list = isObject(data) && data.format === APPLICATIONS_FORMAT ? data.applications : data;
  if (!Array.isArray(list)) throw new WorkspaceError(`${APPLICATIONS} isn't an applications file.`);
  return normalizeJobs(list);
}

// The editor's own writer, so the file stays in lockstep with the app.
const saveApplications = (dir, jobs) => writeAtomic(join(dir, APPLICATIONS), applicationsFile(jobs).text);

const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
const newId = () => Math.random().toString(36).slice(2, 10).padEnd(8, "0");

// Adds an application, or updates the one with this id (or the same company
// and role). A status change sets the date; notes are added, newest first,
// dated, and never replace earlier ones. `interview` and `contact` each add
// one to the application's list; `followUp` (YYYY-MM-DD, or "" to clear) sets
// the follow-up date.
export async function trackApplication(dir, input = {}, { now = new Date() } = {}) {
  const { id, company = "", role = "", status, link, resume, ad, notes = "", followUp, interview, contact } = input;
  if (status !== undefined && !STATUSES.includes(status)) throw new WorkspaceError(`Unknown status "${status}": use ${STATUSES.join(", ")}.`);
  if (followUp !== undefined && followUp !== "" && !/^\d{4}-\d{2}-\d{2}$/.test(followUp))
    throw new WorkspaceError(`followUp "${followUp}" isn't a date: use YYYY-MM-DD.`);
  if (interview?.kind !== undefined && !INTERVIEW_KINDS.includes(interview.kind))
    throw new WorkspaceError(`Unknown interview kind "${interview.kind}": use ${INTERVIEW_KINDS.join(", ")}.`);
  if (interview?.when && !/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/.test(interview.when))
    throw new WorkspaceError(`Interview time "${interview.when}" isn't a date: use YYYY-MM-DD or YYYY-MM-DDTHH:MM.`);
  const jobs = await loadApplications(dir);
  const found = id ? jobs.find((j) => j.id === id) : jobs.find((j) => same(j.company, company) && same(j.role, role));
  if (id && !found) throw new WorkspaceError(`No application with id "${id}".`);
  const note = String(notes).trim() ? `${day(now)}: ${String(notes).trim()}` : "";
  let job;
  if (found) {
    job = found;
    if (status && status !== job.status) Object.assign(job, { status, date: day(now) });
    for (const [k, v] of Object.entries({ company, role, link, resume, ad })) if (typeof v === "string" && v.trim()) job[k] = v;
    if (note) job.notes = job.notes ? `${note}\n${job.notes}` : note;
  } else {
    if (!String(company).trim()) throw new WorkspaceError("Give the company.");
    [job] = normalizeJobs([{ id: newId(), status: status ?? "wishlist", company, role, date: day(now), link, resume, ad, notes: note }]);
    jobs.unshift(job);
  }
  // Through the editor's normaliser, so ids, kinds and fields match the app.
  if (followUp !== undefined) job.followUp = followUp;
  if (interview) job.interviews = [...job.interviews, { kind: "other", ...interview, id: undefined }];
  if (contact) job.contacts = [...job.contacts, { ...contact, id: undefined }];
  Object.assign(job, normalizeJobs([job])[0]);
  await saveApplications(dir, jobs);
  return { action: found ? "updated" : "added", application: job };
}

// `due`: only open applications whose follow-up date has come.
export async function listApplications(dir, { status, due = false, now = new Date() } = {}) {
  const jobs = await loadApplications(dir);
  return jobs.filter((j) => (!status || j.status === status) && (!due || followUpDue(j, day(now))));
}

// ---- the overview ----

const daysBetween = (from, now) => Math.floor((now - new Date(`${from}T00:00:00Z`)) / 86_400_000);

// Every resume in the workspace with its lineage and versions, the
// applications by status, and what needs attention.
export async function workspaceStatus(dir, { now = new Date() } = {}) {
  const index = await loadIndex(dir);
  const resumes = [];
  for (const entry of (await readdir(dir, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!entry.isFile() || !entry.name.toLowerCase().endsWith(".json") || entry.name.toLowerCase() === APPLICATIONS) continue;
    let parsed;
    try {
      parsed = parseResumeText(await readFile(join(dir, entry.name), "utf8"));
    } catch {
      continue; // not a resume
    }
    const meta = index.resumes[entry.name] ?? {};
    resumes.push({
      file: entry.name,
      name: parsed.name,
      person: parsed.resume.info.name,
      mode: parsed.resume.mode,
      template: parsed.resume.theme.template,
      basedOn: meta.basedOn ?? null,
      job: meta.job ?? null,
      copies: [],
      versions: (index.versions[entry.name] ?? []).length,
      updated: (await stat(join(dir, entry.name))).mtime.toISOString(),
    });
  }
  for (const r of resumes) if (r.basedOn) resumes.find((m) => m.file === r.basedOn)?.copies.push(r.file);

  const jobs = await loadApplications(dir);
  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, jobs.filter((j) => j.status === s).length]));
  // A follow-up date the user set wins; without one, 10 quiet days since the
  // last status change count as due.
  const followUps = jobs
    .filter((j) => (j.followUp ? followUpDue(j, day(now)) : ["applied", "interview"].includes(j.status) && /^\d{4}-\d{2}-\d{2}$/.test(j.date)))
    .map((j) => ({ id: j.id, company: j.company, role: j.role, status: j.status, days: j.date ? daysBetween(j.date, now) : null, followUp: j.followUp, due: true }))
    .filter((j) => j.followUp || j.days >= FOLLOW_UP_DAYS);
  const files = new Set(resumes.map((r) => r.file));
  const missingResumes = [...new Set(jobs.map((j) => j.resume).filter((f) => f && !files.has(f)))];
  return { folder: resolve(dir), resumes, applications: { total: jobs.length, byStatus }, followUps, missingResumes };
}

// The printed templates an agent can pick from (theme.template).
const templateRow = ({ id, label, summary, layout, base }) => ({ id, label, summary, layout, ...(base !== id ? { layout_of: base } : {}) });

// The jobs each audience mode usually means, to pick the looks that suit it (a look's `fits`).
const MODE_FITS = { student: ["first-job", "academic"], professional: ["next-job", "long-career", "formal"], developer: ["tech", "next-job"] };
const lookRow = (l) => ({ id: l.id, label: l.name, summary: l.summary, layout: l.layout, tier: l.tier, fits: l.fits });

// The templates an agent can pick. By default (and for one `mode`) the current looks, which
// is what the editor's Look screen shows; the older templates are only in `all` and in a
// `layout` list. `layout` lists every template on one layout; `all` lists every template.
const DESCRIBED = 4; // how many of each kind the short list describes

export function templateList({ all = false, layout, mode } = {}) {
  const older = Object.values(TEMPLATES);
  const everyone = [...LOOKS.map(lookRow), ...older.map(templateRow)];
  if (mode !== undefined && !Object.hasOwn(MODE_TEMPLATES, mode)) throw new WorkspaceError(`Unknown mode "${mode}": use ${Object.keys(MODE_TEMPLATES).join(", ")}.`);
  let chosen;
  let why;
  let others;
  if (all) {
    chosen = everyone;
    why = "every template";
  } else if (layout) {
    chosen = everyone.filter((t) => t.id === layout || t.layout_of === layout || t.layout === layout);
    if (!chosen.length) throw new WorkspaceError(`Unknown layout "${layout}": use one of ${[...new Set(older.map((t) => t.base))].join(", ")}, or a kind: ${[...new Set(everyone.map((t) => t.layout))].join(", ")}.`);
    why = `the templates on the ${layout} layout`;
  } else {
    const fit = mode ? LOOKS.filter((l) => l.fits?.some((f) => MODE_FITS[mode]?.includes(f))) : [];
    const suited = fit.length ? fit : LOOKS;
    // A few of each kind described, the rest by id, so the answer stays short.
    const tiers = [...new Set(suited.map((l) => l.tier))];
    const picked = tiers.flatMap((tier) => suited.filter((l) => l.tier === tier).slice(0, DESCRIBED));
    chosen = picked.map(lookRow);
    others = Object.fromEntries(tiers.map((tier) => [tier, suited.filter((l) => l.tier === tier && !picked.includes(l)).map((l) => l.id).join(", ")]));
    why = mode ? `some of the looks that suit ${mode}` : "some of the current looks";
  }
  return {
    total: everyone.length,
    shown: chosen.length,
    note: `${why}. ${all ? "" : `${everyone.length} templates in all, the older ones included: pass all: true for every one, or layout to see one family. `}Set one with patch_resume: {"op":"set","path":"theme.template","value":"<id>"}; "auto" follows the audience mode.`,
    templates: chosen,
    ...(others ? { more: others } : {}),
  };
}
