// Taking a step of the change log (changelog.js) back, and reading the log for the review. Loaded
// only when first used, so the editor's first load stays small.
//
// Taking a step back (undoStep) is a three-way merge: the step's own changes are reversed on the
// resume as it is now, and anything changed since stays. Where the same place was changed again
// since, what is on the page now wins and the undo is partial. An entry the step added or took away
// goes or comes back if the list was not resized since; otherwise entries could be mixed up, so the
// list is taken back only if nothing in it changed since. Pure: no storage, no React.

const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

// The ids of steps that stand: not taken back by a later step that itself stands.
function active(steps) {
  const undone = new Set();
  const out = new Set();
  for (let i = steps.length - 1; i >= 0; i--) {
    const s = steps[i];
    if (undone.has(s.id)) continue;
    out.add(s.id);
    if (s.undoes) undone.add(s.undoes);
  }
  return out;
}

// The person's own changes that stand, newest first (the review lists them with Undo).
export function ownSteps(steps) {
  const standing = active(steps);
  return steps.filter((s) => s.who === "person" && !s.undo && standing.has(s.id)).reverse();
}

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

// What the toast says once `step` is taken back (`result` from undoStep).
export const undoneText = (result, step) =>
  result.partial ? "Undone, except what was changed since" : step.undo ? "Change put back" : "Change undone";

// "About you › summary changed", or "…, and 2 more".
export function stepLabel(step) {
  const [first, ...rest] = step.changes;
  return rest.length ? `${first.text}, and ${rest.length} more` : first.text;
}
