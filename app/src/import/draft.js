import { applyParts } from "./apply.js";

// An import in progress, kept on this device so leaving half way loses nothing.
// One draft per resume, under its own key (the resume's storage keys are not touched).
//
//   { v: 1, file, kind, language, base, parts, unplaced, at, touched }
//
// `base` is the page as it was when the import began. Every part has a `state` ("todo", "done",
// "skipped"); so does every entry of a part with entries. The page is always base plus what was confirmed.
export const draftKey = (id) => `shortlist:import:${id}`;

const clone = (value) => JSON.parse(JSON.stringify(value));
const NOUN = { experience: "job", volunteering: "role", education: "school", projects: "project", certificates: "certificate", languages: "language" };

export function makeDraft(result, { file = "", base }) {
  return {
    v: 1,
    file,
    kind: result.kind,
    language: result.language,
    note: result.note ?? null,
    base,
    parts: result.parts.map((p) => ({ ...clone(p), state: "todo", ...(p.entries && { entries: p.entries.map((e) => ({ ...clone(e), state: "todo" })) }) })),
    unplaced: result.unplaced.map((u) => ({ ...u, keep: false })),
    tail: "todo",
    at: 0,
    touched: false,
  };
}

export function loadDraft(id, storage = window.localStorage) {
  try {
    const raw = storage.getItem(draftKey(id));
    const draft = raw ? JSON.parse(raw) : null;
    return draft && draft.v === 1 && Array.isArray(draft.parts) ? draft : null;
  } catch {
    return null;
  }
}

export function saveDraft(id, draft, storage = window.localStorage) {
  try {
    storage.setItem(draftKey(id), JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

export function clearDraft(id, storage = window.localStorage) {
  try {
    storage.removeItem(draftKey(id));
  } catch {
    // nothing to clear
  }
}

// One screen of confirming each: a part, or each entry of a part with several, then the lines we could not place.
export function stepsOf(draft) {
  const steps = [];
  draft.parts.forEach((part, p) => {
    if (part.entries) part.entries.forEach((_, e) => steps.push({ part: p, entry: e }));
    else steps.push({ part: p, entry: null });
  });
  if (draft.unplaced.length) steps.push({ part: null, entry: null, tail: true });
  return steps;
}

export function stateOf(draft, step) {
  if (step.tail) return draft.tail;
  const part = draft.parts[step.part];
  return step.entry === null ? part.state : part.entries[step.entry].state;
}

export function withState(draft, step, state) {
  const next = clone(draft);
  next.touched = true;
  if (step.tail) next.tail = state;
  else if (step.entry === null) next.parts[step.part].state = state;
  else next.parts[step.part].entries[step.entry].state = state;
  return next;
}

// The first step still to do at or after `from`, going round once; -1 when everything is checked.
export function nextTodo(draft, from = 0) {
  const steps = stepsOf(draft);
  for (let k = 0; k < steps.length; k++) {
    const i = (from + k) % steps.length;
    if (stateOf(draft, steps[i]) === "todo") return i;
  }
  return -1;
}

// A part counts as checked once every one of its steps has been confirmed or skipped.
export function progress(draft) {
  const units = draft.parts.map((p) => (p.entries ? p.entries.every((e) => e.state !== "todo") : p.state !== "todo"));
  if (draft.unplaced.length) units.push(draft.tail !== "todo");
  return { checked: units.filter(Boolean).length, total: units.length };
}

export const partState = (part) => (part.entries ? (part.entries.every((e) => e.state === "todo") ? "todo" : part.entries.every((e) => e.state !== "todo") ? (part.entries.some((e) => e.state === "done") ? "done" : "skipped") : "todo") : part.state);

// "Experience, job 2 of 3"
export function labelOf(draft, step) {
  if (step.tail) return "We weren't sure where this goes";
  const part = draft.parts[step.part];
  if (!part.entries || part.entries.length < 2) return part.title;
  const noun = NOUN[part.id] ?? "entry";
  return `${part.title}, ${noun} ${step.entry + 1} of ${part.entries.length}`;
}

// The resume as it stands: the base page plus every confirmed part and entry, and the leftover lines that were kept.
export function pageOf(draft) {
  const parts = draft.parts
    .map((p) => (p.entries ? { ...p, entries: p.entries.filter((e) => e.state === "done") } : p))
    .filter((p) => (p.entries ? p.entries.length > 0 : p.state === "done"));
  const other = draft.unplaced.filter((u) => u.keep && draft.tail === "done").map((u) => u.text);
  return applyParts(draft.base, parts, { language: parts.length ? draft.language : undefined, other });
}
