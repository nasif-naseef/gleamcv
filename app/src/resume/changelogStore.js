// The change log (changelog.js) kept across reloads: one per resume, under logKey(id) (shortlist:log:<id>),
// through the storage interface (browserStore.js). It loads with the log: on the first change, or when the
// review screen lists the steps (ui/useChangeLog.js), never with the editor.
//
// Kept small. A step is stored as the places it changed, not as the whole resume on each side (`pack`):
// an object keeps only the keys that changed, a list that kept its length only the items that changed
// (and its length), and anything else (a list that grew or shrank, a text) both whole values. The photo
// is left out: it is megabytes, and the resume keeps it. At most LIMIT steps and BYTES of text are kept,
// the oldest dropped first.
//
// When the log loads, each step's two sides are rebuilt over the resume as it was saved (`unpack`): the
// places the step changed hold what they held then, and every other place holds the same value on both
// sides, which the undo merge (changelogUndo.js) leaves as it is now. A list that kept its length gets
// that length back, so a step taken back after a reload merges exactly as it did before: later edits
// stay. A step's photo change is not undone after a reload; a step that changed only the photo is dropped.
//
// The resume always wins the room. A log that does not fit is trimmed, then removed; a save of the
// resume (or the list, or the jobs) that finds the device full removes every log first (browserStore.js),
// so "Not saved" is never the log's doing. A log is written only when its resume is in storage.
//
// Two tabs: a log is saved only over the copy this page last read or wrote (store.js's version check).
// When another tab saved one since, this page stops saving its log until it reads it again (the next
// time the resume opens); the other tab's log is never written over. A log that was removed to make room
// is simply written again. Plain JS, no React.

import { LOG_PREFIX, browserStore } from "./browserStore";
import { LIMIT, emptyLog } from "./changelog";
import { keyFor } from "./library";
import { diffResumes } from "./review";

export { aiToastText, record } from "./changelog";

// Where a resume's log is kept. Deleting the resume removes it (library.js deleteResume), and so does
// erasing everything (every shortlist:* key).
export const logKey = (id) => LOG_PREFIX + id;

export const BYTES = 200_000; // text kept per resume, about 4% of a browser's usual 5 MB
export const VERSION = 1;

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

// Deep equality; unchanged parts of two resumes are mostly the very same objects, so this is quick.
function equal(a, b) {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => equal(v, b[i]));
  if (!isObject(a) || !isObject(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((k) => k in b && equal(a[k], b[k]));
}

// What changed from `before` to `after`, as small as the undo merge allows; null when nothing did.
// `path` is where this is in the resume ("" at the top): the photo, info.photourl, is left out.
export function pack(before, after, path = "") {
  if (equal(before, after)) return null;
  if (isObject(before) && isObject(after)) {
    const o = {};
    for (const k of new Set([...Object.keys(before), ...Object.keys(after)])) {
      if (path === "info" && k === "photourl") continue;
      const d = pack(before[k], after[k], path ? `${path}.${k}` : k);
      if (d) o[k] = d;
    }
    return Object.keys(o).length ? { o } : null;
  }
  if (Array.isArray(before) && Array.isArray(after) && before.length === after.length) {
    const i = {};
    before.forEach((v, j) => {
      const d = pack(v, after[j], `${path}.${j}`);
      if (d) i[j] = d;
    });
    return Object.keys(i).length ? { n: before.length, i } : null;
  }
  return { b: before, a: after };
}

const put = (object, key, value) => {
  if (value === undefined) delete object[key];
  else object[key] = value;
};

// The two sides of a packed change, rebuilt over `base` (the resume as it is saved): [before, after].
export function unpack(node, base) {
  if (!isObject(node)) throw new Error("not a change");
  if (isObject(node.o)) {
    const at = isObject(base) ? base : {};
    const before = { ...at };
    const after = { ...at };
    for (const [k, child] of Object.entries(node.o)) {
      const [b, a] = unpack(child, at[k]);
      put(before, k, b);
      put(after, k, a);
    }
    return [before, after];
  }
  if (isObject(node.i)) {
    const { n } = node;
    if (!Number.isInteger(n) || n < 1 || n > 10_000) throw new Error("not a list");
    const list = Array.isArray(base) ? base : [];
    const before = [];
    const after = [];
    const holes = [];
    for (let j = 0; j < n; j++) {
      if (node.i[j]) [before[j], after[j]] = unpack(node.i[j], list[j]);
      else if (j < list.length) before[j] = after[j] = list[j];
      else holes.push(j);
    }
    // The list is shorter now than it was: a place it no longer has holds the same on both sides (the
    // merge then keeps the list as it is now, as it did before the reload).
    const fill = before[Object.keys(node.i).find((j) => j < n)];
    for (const j of holes) before[j] = after[j] = fill;
    return [before, after];
  }
  return [node.b, node.a];
}

// ---- the log as it is kept ----

const kept = new WeakMap(); // step -> { value, size }: each step is packed once

function keptStep(step) {
  if (!kept.has(step)) {
    const d = pack(step.before, step.after);
    let value = null;
    if (d) {
      value = { id: step.id, who: step.who, at: step.at, d };
      if (step.undo) value.undo = true;
      if (step.undoes) value.undoes = step.undoes;
    }
    kept.set(step, { value, size: value ? JSON.stringify(value).length + 1 : 0 });
  }
  return kept.get(step);
}

// What is saved for `log`: the newest steps that fit in LIMIT steps and `bytes` of text.
export function encode(log, bytes = BYTES) {
  const steps = [];
  let size = 0;
  for (let i = log.steps.length - 1; i >= 0 && steps.length < LIMIT; i--) {
    const { value, size: one } = keptStep(log.steps[i]);
    if (!value) continue;
    if (size + one > bytes) break;
    size += one;
    steps.unshift(value);
  }
  return { v: VERSION, next: log.next, steps };
}

// The log saved as `raw`, rebuilt over `resume` (the resume as it is saved). Anything that cannot be read
// is left out; nothing readable is an empty log.
export function decode(raw, resume) {
  if (!isObject(raw) || raw.v !== VERSION || !Array.isArray(raw.steps)) return emptyLog();
  const steps = [];
  for (const s of raw.steps) {
    try {
      if (!isObject(s) || !Number.isInteger(s.id) || s.id <= (steps.at(-1)?.id ?? 0)) continue;
      const [before, after] = unpack(s.d, resume);
      const changes = diffResumes(before, after);
      if (!changes.length) continue;
      const who = s.who === "ai" ? "ai" : "person";
      const step = { id: s.id, who, at: Number.isFinite(s.at) ? s.at : 0, before, after, changes };
      if (s.undo === true) step.undo = true;
      if (Number.isInteger(s.undoes)) step.undoes = s.undoes;
      kept.set(step, { value: s, size: JSON.stringify(s).length + 1 });
      steps.push(step);
    } catch {
      // A step that cannot be read is left out.
    }
  }
  const last = steps.at(-1)?.id ?? 0;
  return { steps: steps.slice(-LIMIT), next: Math.max(Number.isInteger(raw.next) ? raw.next : 1, last + 1) };
}

// ---- in this browser ----

// For each storage, the version of each log this page last read or wrote. A key that is missing: this page
// has not read that log, or another tab saved one since, so this page does not write it.
const held = new WeakMap();
const versions = (storage) => {
  if (!held.has(storage)) held.set(storage, new Map());
  return held.get(storage);
};

// The log saved for resume `id`, rebuilt over `resume` (the resume as it was read); empty when none is.
export function loadLog(id, resume, storage = window.localStorage) {
  const key = logKey(id);
  const copy = browserStore(storage).load(key);
  versions(storage).set(key, copy?.version ?? null);
  return copy ? decode(copy.value, resume) : emptyLog();
}

// Saves `log` for resume `id`. Answers whether it was written. Nothing is written when the resume itself
// is not saved (deleted, erased, or a first visit's blank page), or another tab saved the log since this
// page read it. A log that does not fit loses its oldest half, again and again; when not even an empty one
// fits, it is removed.
export function saveLog(id, log, storage = window.localStorage) {
  const key = logKey(id);
  const mine = versions(storage);
  const store = browserStore(storage);
  if (!mine.has(key) || store.load(keyFor(id)) === null) return false;
  let value = encode(log);
  for (;;) {
    const result = store.save(key, value, { version: mine.get(key) });
    if (result.ok) {
      mine.set(key, result.version);
      return true;
    }
    if (result.stale) {
      // Removed since (to make room for a save): write it again. Saved by another tab: leave it.
      if (result.stale.version === null) mine.set(key, null);
      else {
        mine.delete(key);
        return false;
      }
    } else if (value.steps.length) value = { ...value, steps: value.steps.slice(Math.ceil(value.steps.length / 2)) };
    else {
      try {
        storage.removeItem(key);
        mine.set(key, null);
      } catch {
        // Blocked storage holds no log.
      }
      return false;
    }
  }
}
