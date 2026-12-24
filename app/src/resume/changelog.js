// One log of changes to the open resume, whoever made them: the person typing or clicking, or an AI
// in a live session. Each step is { id, who, at, before, after, changes }: `changes` are the
// path-level changes of review.js (diffResumes), so a step reads the same way in the change review,
// and `before`/`after` are the whole resume on each side, to take the step back.
//
// Taking a step back (undoStep) is a three-way merge: the step's own changes are reversed on the
// resume as it is now, and anything changed since stays. Where the same place was changed again
// since, what is on the page now wins and the undo is partial. An entry the step added or took away
// goes or comes back if the list was not resized since; otherwise entries could be mixed up, so the
// list is taken back only if nothing in it changed since.
//
// Undoing makes a step too (`undo: true`, and `undoes`: the id of the step it took back), so undoing
// an undo puts the change back. Pure: no storage, no React.

import { diffResumes } from "./review";

export const LIMIT = 50; // steps kept; the oldest go first
export const MERGE_MS = 60_000; // typing in the same place, with pauses under this, is one step

const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const places = (changes) => [...new Set(changes.map((c) => c.path.join(".")))].sort().join("|");

export const emptyLog = () => ({ steps: [], next: 1 });

// The log with the change from `before` to `after` added. `meta`: { who: "person" | "ai", undo?,
// undoes? }. A person typing on in the same places as their last step adds to that step instead.
export function record(log, before, after, meta, at = Date.now()) {
  const changes = diffResumes(before, after);
  if (!changes.length) return log;
  const who = meta.who === "ai" ? "ai" : "person";
  const last = log.steps.at(-1);
  // The last step is never taken back by a later one, so it stands; `after === before` says nothing
  // went unrecorded in between.
  if (last && who === "person" && last.who === "person" && !last.undo && !meta.undo && at - last.at < MERGE_MS && last.after === before && places(changes) === places(last.changes)) {
    const merged = diffResumes(last.before, after);
    if (!merged.length) return { ...log, steps: log.steps.slice(0, -1) }; // typed back to how it was
    return { ...log, steps: [...log.steps.slice(0, -1), { ...last, at, after, changes: merged }] };
  }
  const step = { id: log.next, who, at, before, after, changes };
  if (meta.undo) step.undo = true;
  if (meta.undoes) step.undoes = meta.undoes;
  return { steps: [...log.steps, step].slice(-LIMIT), next: log.next + 1 };
}

// The ids of steps that stand: not taken back by a later step that itself stands.
function active(log) {
  const undone = new Set();
  const out = new Set();
  for (let i = log.steps.length - 1; i >= 0; i--) {
    const s = log.steps[i];
    if (undone.has(s.id)) continue;
    out.add(s.id);
    if (s.undoes) undone.add(s.undoes);
  }
  return out;
}

// The person's own changes that stand, newest first (the review lists them with Undo).
export function ownSteps(log) {
  const standing = active(log);
  return log.steps.filter((s) => s.who === "person" && !s.undo && standing.has(s.id)).reverse();
}

export const findStep = (log, id) => log.steps.find((s) => s.id === id) ?? null;

// ---- taking a step back ----

const lines = (s) => s.split("\n");

// Where `longer` has one item that `shorter` lacks, all else in the same order; -1 if it is not so.
function oneMore(shorter, longer) {
  if (longer.length !== shorter.length + 1) return -1;
  let i = 0;
  while (i < shorter.length && same(shorter[i], longer[i])) i++;
  for (let j = i; j < shorter.length; j++) if (!same(shorter[j], longer[j + 1])) return -1;
  return i;
}

// `target` over `current`, where `base` is what the step left: a value only the step changed goes
// back; a value changed since stays, and counts as a conflict.
function carry(base, target, current, conflicts) {
  if (same(current, base)) return target;
  if (same(target, base)) return current;
  if (isObject(base) && isObject(target) && isObject(current)) {
    const out = {};
    for (const k of new Set([...Object.keys(base), ...Object.keys(target), ...Object.keys(current)])) {
      const v = carry(base[k], target[k], current[k], conflicts);
      if (v !== undefined) out[k] = v;
    }
    return out;
  }
  if (Array.isArray(base) && Array.isArray(target) && Array.isArray(current) && base.length === current.length) {
    // A list the step edited in place, and nobody resized since: place by place.
    if (base.length === target.length) return current.map((v, i) => carry(base[i], target[i], v, conflicts));
    // The step added one entry (or took one away), and nobody resized the list since: that entry goes
    // (or comes back), and the others are carried place by place.
    const added = oneMore(target, base);
    if (added >= 0 && same(current[added], base[added])) {
      const rest = current.filter((_, i) => i !== added);
      return rest.map((v, i) => carry(base[i < added ? i : i + 1], target[i], v, conflicts));
    }
    const removed = oneMore(base, target);
    if (removed >= 0) {
      const out = current.map((v, i) => carry(base[i], target[i < removed ? i : i + 1], v, conflicts));
      out.splice(removed, 0, target[removed]);
      return out;
    }
  }
  // The bullets of one description: line by line, when no line was added or taken away since.
  if (typeof base === "string" && typeof target === "string" && typeof current === "string" && base.includes("\n")) {
    const [b, t, c] = [lines(base), lines(target), lines(current)];
    if (b.length === t.length && b.length === c.length) return c.map((v, i) => carry(b[i], t[i], v, conflicts)).join("\n");
  }
  conflicts.count += 1;
  return current;
}

// `resume` with `step` taken back. partial: something it changed was changed again since and stays.
// done: false when nothing could be taken back.
export function undoStep(resume, step) {
  const conflicts = { count: 0 };
  const next = carry(step.after, step.before, resume, conflicts);
  const done = !same(next, resume);
  return { resume: done ? next : resume, partial: done && conflicts.count > 0, done };
}

// ---- words ----

// "About you › summary changed", or "…, and 2 more".
export function stepLabel(step) {
  const [first, ...rest] = step.changes;
  return rest.length ? `${first.text}, and ${rest.length} more` : first.text;
}

// What the undo toast says about an AI's step.
export function aiToastText(step) {
  if (step.changes.length > 1) return `Your AI made ${step.changes.length} changes`;
  const [c] = step.changes;
  return `Your AI ${c.kind} ${c.label}`;
}
