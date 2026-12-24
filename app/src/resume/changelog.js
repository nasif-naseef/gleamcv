// One log of changes to the open resume, whoever made them: the person typing or clicking, or an AI
// in a live session. Each step is { id, who, at, before, after, changes }: `changes` are the
// path-level changes of review.js (diffResumes), so a step reads the same way in the change review,
// and `before`/`after` are the whole resume on each side, to take the step back.
//
// Undoing makes a step too (`undo: true`, and `undoes`: the id of the step it took back), so undoing
// an undo puts the change back. Taking a step back, and reading the log for the review, are in
// changelogUndo.js, which loads only when first used: the editor's first load stays small.
// Pure: no storage, no React.

import { diffResumes } from "./review";

export const LIMIT = 50; // steps kept; the oldest go first
export const MERGE_MS = 60_000; // typing in the same place, with pauses under this, is one step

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
  const joins = last && who === "person" && last.who === "person" && !last.undo && !meta.undo && at - last.at < MERGE_MS;
  if (joins && last.after === before && places(changes) === places(last.changes)) {
    const merged = diffResumes(last.before, after);
    if (!merged.length) return { ...log, steps: log.steps.slice(0, -1) }; // typed back to how it was
    return { ...log, steps: [...log.steps.slice(0, -1), { ...last, at, after, changes: merged }] };
  }
  const step = { id: log.next, who, at, before, after, changes };
  if (meta.undo) step.undo = true;
  if (meta.undoes) step.undoes = meta.undoes;
  return { steps: [...log.steps, step].slice(-LIMIT), next: log.next + 1 };
}

export const findStep = (log, id) => log.steps.find((s) => s.id === id) ?? null;

// What the undo toast says about an AI's step.
export function aiToastText(step) {
  if (step.changes.length > 1) return `Your AI made ${step.changes.length} changes`;
  const [c] = step.changes;
  return `Your AI ${c.kind} ${c.label}`;
}
