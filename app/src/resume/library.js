// Several resumes in one browser. A small index lists them; each resume is
// stored under its own key, so one large photo can't stop the others saving.
// The first resume keeps the original "resume:v2" key: data saved before
// there were several resumes simply becomes resume number one.

import { fileSlug } from "./filename";
import { LEGACY_KEYS, STORAGE_KEY, loadResume, saveResume, clearResume, emptyResume, isResumeEmpty, normalizeResume } from "./model";
import { getMode } from "./modes";
import { fromJsonResume, isJsonResume, toJsonResume } from "./jsonresume";
import { toPlainText } from "./plaintext";
import { browserPaper } from "./paper";
import { newResume } from "./styles";
import { LOG_PREFIX, browserStore } from "./browserStore";
import { problems } from "../import/errors";

export const INDEX_KEY = "resumes:index";
export const MAIN_ID = "main";

export const keyFor = (id) => (id === MAIN_ID ? STORAGE_KEY : `${STORAGE_KEY}:${id}`);

const newId = () => Math.random().toString(36).slice(2, 10);
const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

export function loadIndex(storage = window.localStorage) {
  const raw = browserStore(storage).load(INDEX_KEY)?.value;
  const seen = new Set();
  const items = (isObject(raw) && Array.isArray(raw.items) ? raw.items : [])
    .filter((i) => isObject(i) && typeof i.id === "string" && /^[\w-]+$/.test(i.id) && !seen.has(i.id) && seen.add(i.id))
    .map((i) => ({ id: i.id, name: typeof i.name === "string" ? i.name : "" }));
  if (!items.length) items.push({ id: MAIN_ID, name: "" });
  const active = items.some((i) => i.id === raw?.active) ? raw.active : items[0].id;
  return { active, items };
}

export const saveIndex = (index, storage = window.localStorage) => browserStore(storage).save(INDEX_KEY, index).ok;

// What the switcher shows for a resume: its own name, else the person's name.
// `resume`, here and in the functions below: the one on screen, which is given
// while the last write of it failed and the stored copy is behind.
export function describe(item, storage = window.localStorage, resume = loadResume(storage, keyFor(item.id))) {
  const fallback = resume.info.name.trim() || "Untitled resume";
  return { ...item, title: item.name.trim() || fallback, mode: getMode(resume.mode).label, person: resume.info.name.trim() };
}

// The operations return the next index; they also write the resume data.
export function createResume(index, { from, name = "", resume: onScreen } = {}, storage = window.localStorage) {
  const id = newId();
  const resume = onScreen ?? (from ? loadResume(storage, keyFor(from)) : newResume(browserPaper()));
  if (!saveResume(resume, storage, keyFor(id))) return index;
  return { active: id, items: [...index.items, { id, name }] };
}

export function renameResume(index, id, name) {
  return { ...index, items: index.items.map((i) => (i.id === id ? { ...i, name } : i)) };
}

// The hints a person put away on the check screen, kept for each resume.
export const checkDismissedKey = (id) => `shortlist:check:dismissed:${id}`;

// Its change log, so undo survives a reload (changelogStore.js). Deleting the resume removes it for good.
export const logKey = (id) => LOG_PREFIX + id;

export function deleteResume(index, id, storage = window.localStorage) {
  clearResume(storage, keyFor(id));
  storage.removeItem(reviewKey(id));
  storage.removeItem(checkDismissedKey(id));
  storage.removeItem(logKey(id));
  const items = index.items.filter((i) => i.id !== id);
  if (!items.length) return { active: MAIN_ID, items: [{ id: MAIN_ID, name: "" }] };
  const at = index.items.findIndex((i) => i.id === id);
  const active = index.active === id ? items[Math.min(at, items.length - 1)].id : index.active;
  return { active, items };
}

// Deleting can be undone for a few seconds: keep what deleteResume removes
// (the stored text, the name and the place in the list) to put it back.
export function deleteResumeWithUndo(index, id, storage = window.localStorage) {
  const at = index.items.findIndex((i) => i.id === id);
  const deleted = { section: "resume", label: "Resume deleted", item: index.items[at], at, text: storage.getItem(keyFor(id)), review: storage.getItem(reviewKey(id)), dismissed: storage.getItem(checkDismissedKey(id)), last: index.items.length === 1 };
  return { index: deleteResume(index, id, storage), deleted };
}

export function undeleteResume(index, deleted, storage = window.localStorage) {
  const { item, at, text, last } = deleted;
  if (!item) return index;
  try {
    if (text !== null) storage.setItem(keyFor(item.id), text);
    if (deleted.review) storage.setItem(reviewKey(item.id), deleted.review);
    if (deleted.dismissed) storage.setItem(checkDismissedKey(item.id), deleted.dismissed);
  } catch {
    return index; // storage full: leave things as they are rather than restore half
  }
  let items = index.items.filter((i) => i.id !== item.id);
  // Deleting the last resume left a blank one in its place. If it's still blank, it goes.
  const blank = last && item.id !== MAIN_ID && items.find((i) => i.id === MAIN_ID && !i.name);
  if (blank && isResumeEmpty(loadResume(storage, STORAGE_KEY))) {
    items = items.filter((i) => i !== blank);
    clearResume(storage, STORAGE_KEY);
  }
  items.splice(Math.min(at, items.length), 0, item);
  return { active: item.id, items };
}

// Everything this site keeps in the browser: every resume, the list, the applications, the change logs, the
// review copies, the put-away hints, the look, the backup date and the session's address. Other
// sites' keys (on localhost, another project's) stay.
const OWN_KEYS = [INDEX_KEY, "jobs:v1", ...LEGACY_KEYS];
const isOwnKey = (key) => key === STORAGE_KEY || key.startsWith(`${STORAGE_KEY}:`) || key.startsWith("shortlist:") || OWN_KEYS.includes(key);
export function eraseEverything(storage = window.localStorage, session = window.sessionStorage) {
  for (const area of [storage, session]) {
    try {
      for (const key of browserStore(area).list()) if (isOwnKey(key)) area.removeItem(key);
    } catch {
      // A browser that blocks site data has nothing kept to erase.
    }
  }
}

// ---- backup files ----

export const stripBom = (text) => (typeof text === "string" ? text.replace(/^\uFEFF/, "") : text);

// The product was called Shortlist until 0.2.0 and these names are the saved
// work's contract, so they keep the old name and must never be renamed: the
// backup id below, the JSON Resume block `meta.shortlist`, the PDF's embedded
// file `shortlist-resume.json`, the storage keys (`resume:v2`, `resumes:index`,
// `jobs:v1` and every `shortlist:*` key, the cache names `shortlist-*` and the
// IndexedDB `shortlist-files`), the `.shortlist/` history folder, the CLI
// hand-off (`shortlist:handoff`, `window.__SHORTLIST_IMPORT__`) and the
// applications file id `shortlist-applications`. Older copies open new files
// and new copies open old ones. app/src/rename.test.js keeps the list honest.
export const BACKUP_FORMAT = "shortlist";
// Files saved before the first rename (to Shortlist) carry the old id; keep reading them.
export const LEGACY_BACKUP_FORMATS = ["custom-resume-generator"];

export function backupFile(id, name, storage = window.localStorage, resume = loadResume(storage, keyFor(id))) {
  const payload = { format: BACKUP_FORMAT, version: 1, exportedAt: new Date().toISOString(), name, resume };
  // Named after the person, in any script (filename.js).
  const base = fileSlug(name.trim() || resume.info.name.trim());
  return { filename: `${base}.json`, text: JSON.stringify(payload, null, 2) };
}

// The same resume as a JSON Resume file, for other tools.
export function jsonResumeFile(id, name, storage = window.localStorage, resume = loadResume(storage, keyFor(id))) {
  const { filename } = backupFile(id, name, storage, resume);
  return { filename: filename.replace(/\.json$/, ".jsonresume.json"), text: JSON.stringify(toJsonResume(resume), null, 2) };
}

// The same resume as plain text (headings, entries, bullets), for pasting into
// an application form or an ATS.
export function plainTextFile(id, name, storage = window.localStorage, resume = loadResume(storage, keyFor(id))) {
  const { filename } = backupFile(id, name, storage, resume);
  return { filename: filename.replace(/\.json$/, ".txt"), text: toPlainText(resume) };
}

// The resume for a Word file, and its file name; docx.js builds the file.
export function wordSource(id, name, storage = window.localStorage, resume = loadResume(storage, keyFor(id))) {
  const { filename } = backupFile(id, name, storage, resume);
  return { filename: filename.replace(/\.json$/, ".docx"), resume };
}

// Reads a backup (or a bare resume object). Throws an Error whose message is
// written for the person who picked the file.
// The biggest backup or applications file that is read. A resume with a photo is under 3 MB, and
// a file is refused by its size before it is read, because reading a file of hundreds of MB freezes the tab.
export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export function checkFileSize(file) {
  if (file.size > MAX_FILE_BYTES) throw problems.tooBig(MAX_FILE_BYTES);
}

export function parseBackup(text) {
  let data;
  try {
    data = JSON.parse(stripBom(text)); // Windows editors often save a BOM first
  } catch {
    throw new Error("That file isn't a resume backup: it isn't valid JSON.");
  }
  if (!isObject(data)) throw new Error("That file isn't a resume backup.");
  // A JSON Resume file (from another builder or exporter) is read too.
  if (isJsonResume(data)) {
    const resume = normalizeResume(fromJsonResume(data).resume);
    if (isResumeEmpty(resume)) throw new Error("That JSON Resume file has no resume content in it.");
    return { resume, name: "" };
  }
  const wrapped = data.format === BACKUP_FORMAT || LEGACY_BACKUP_FORMATS.includes(data.format);
  const resume = normalizeResume(wrapped ? data.resume : data);
  if (isResumeEmpty(resume)) throw new Error("That file has no resume content in it.");
  return { resume, name: wrapped && typeof data.name === "string" ? data.name.trim().slice(0, 200) : "" };
}

// An imported resume is always added as a new one, never written over another.
// Unnamed, it's called "<person> (imported)" so it can't be mistaken for the original.
export function importResume(index, { resume, name: given }, storage = window.localStorage) {
  const id = newId();
  const name = given.trim() || `${resume.info.name.trim() || "Resume"} (imported)`;
  if (!saveResume(resume, storage, keyFor(id))) throw new Error("There isn't enough storage space left to import it.");
  return { active: id, items: [...index.items, { id, name }] };
}

// ---- hand-off from the command line ----

// `gleamcv open resume.json` serves this app with the file's text in
// window.__SHORTLIST_IMPORT__ = { id, text }. It is imported once per id (a
// reload doesn't add it again), always as a new resume. Returns the next index,
// or null when there's nothing new to import. Throws parseBackup's errors.
export const HANDOFF_KEY = "shortlist:handoff";

//
// When an agent changed the file, the hand-off also carries `before`: the
// file's previous version. It is kept beside the new resume (reviewKey) so the
// editor can show what changed, with Keep or Undo for each change. A `before`
// that can't be read is ignored: the resume opens as it always did.
export function consumeHandoff(handoff, storage = window.localStorage) {
  if (!isObject(handoff) || typeof handoff.id !== "string" || typeof handoff.text !== "string") return null;
  if (storage.getItem(HANDOFF_KEY) === handoff.id) return null;
  const index = importResume(loadIndex(storage), parseBackup(handoff.text), storage);
  saveIndex(index, storage);
  storage.setItem(HANDOFF_KEY, handoff.id);
  if (typeof handoff.before === "string") {
    try {
      saveReview(index.active, { before: parseBackup(handoff.before).resume, kept: [] }, storage);
    } catch {
      // No review, just the resume.
    }
  }
  return index;
}

// ---- reviewing an agent's changes (see review.js) ----

export const reviewKey = (id) => `shortlist:review:${id}`;

// { before, kept }: the resume before the agent's edit, and the keys of the
// changes already kept. null when there is nothing to review.
export function loadReview(id, storage = window.localStorage) {
  try {
    const raw = JSON.parse(storage.getItem(reviewKey(id)));
    if (!isObject(raw) || !isObject(raw.before)) return null;
    return { before: normalizeResume(raw.before), kept: Array.isArray(raw.kept) ? raw.kept.filter((k) => typeof k === "string") : [] };
  } catch {
    return null;
  }
}

export function saveReview(id, review, storage = window.localStorage) {
  try {
    if (review) storage.setItem(reviewKey(id), JSON.stringify(review));
    else storage.removeItem(reviewKey(id));
    return true;
  } catch {
    return false;
  }
}
