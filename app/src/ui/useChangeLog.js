import { useCallback, useEffect, useRef, useState } from "react";
// The log itself (resume/changelog.js), and where it is kept (resume/changelogStore.js), load with the
// first change, to keep the editor's first load small.
let changelog;
const loadChangelog = () =>
  (changelog ??= import("../resume/changelogStore").catch((error) => {
    changelog = null; // a failed load is tried again with the next change
    throw error;
  }));
const findStep = (log, id) => log.steps.find((s) => s.id === id) ?? null;

// The change log of the open resume, for this visit (resume/changelog.js). Every change to the
// resume is recorded once it is on screen, as the person's unless whoever makes it says otherwise
// with `change(next, meta)`: an AI's edit, an undo, or a copy loaded from another tab (`skip`).
// An AI's step and every undo get the undo toast; its Undo takes back that step only.
// The log is kept for each resume (`id`), so undo works after a reload too: it is saved after each step,
// and comes back with the first change, or when the review or Your changes lists the steps (`load`).
export function useChangeLog(store, id) {
  const { resume, replaceResume } = store;
  const [log, setLog] = useState(() => ({ steps: [], next: 1 }));
  const logRef = useRef(log);
  const prev = useRef(resume);
  const read = useRef(resume); // the resume as it was read: the saved log is rebuilt over it
  const latest = useRef(resume);
  latest.current = resume;
  const queue = useRef(Promise.resolve());
  const pending = useRef(null); // { next, meta }: what the next change on screen is
  const [toast, setToast] = useState(null); // { id, label }: the step the undo toast offers
  const [ready, setReady] = useState(false); // the saved log has been read (or could not be)

  // Brings back the log saved for this resume, once; the changes after it wait for it.
  const load = useCallback(() => {
    const first = read.current;
    if (!first) return;
    read.current = null;
    queue.current = queue.current
      .then(loadChangelog)
      .then(({ loadLog }) => {
        const saved = loadLog(id, first);
        if (saved.steps.length) setLog((logRef.current = saved));
      })
      .catch(() => {})
      .then(() => setReady(true));
  }, [id]);

  useEffect(() => {
    const before = prev.current;
    if (before === resume) return;
    prev.current = resume;
    const meta = pending.current?.next === resume ? pending.current.meta : { who: "person" };
    pending.current = null;
    if (meta.skip) return;
    const at = Date.now();
    load();
    // Each change is recorded after the one before it: the chain keeps their order while the log loads.
    queue.current = queue.current
      .then(loadChangelog)
      .then(({ aiToastText, record, saveLog }) => {
        const next = record(logRef.current, before, resume, meta, at);
        if (next === logRef.current) return;
        // A new step, not typing added to the last one (or typed back away).
        const added = next.next !== logRef.current.next;
        logRef.current = next;
        setLog(next);
        saveLog(id, next);
        if (!added) return;
        const step = next.steps.at(-1);
        if (step.who === "ai") setToast({ id: step.id, label: aiToastText(step) });
        else if (step.undo) setToast({ id: step.id, label: meta.text ?? "Change undone" });
      })
      .catch(() => {}); // a change that could not be recorded must not stop the ones after it
  }, [resume, id, load]);

  // Puts `next` on screen, recorded with `meta` ({ who, undo, undoes, text, skip }).
  const change = useCallback(
    (next, meta) => {
      pending.current = { next, meta };
      replaceResume(next);
    },
    [replaceResume]
  );

  // Takes back one step. Resolves to false when everything it changed was changed again since.
  // The merge loads on first use (resume/changelogUndo.js), to keep the editor's first load small.
  const undo = useCallback(
    async (step) => {
      const { undoStep, undoneText } = await import("../resume/changelogUndo");
      const result = undoStep(latest.current, step);
      if (!result.done) return false;
      change(result.resume, { who: "person", undo: true, undoes: step.id, text: undoneText(result, step) });
      return true;
    },
    [change]
  );

  const dismissToast = useCallback(() => setToast(null), []);

  return {
    change,
    undo,
    load,
    // False until the saved log has been read, so a list of the steps does not say "none" too early.
    ready,
    steps: log.steps,
    toast,
    dismissToast,
    // The toast's Undo: resolves to false when there was nothing left to take back.
    undoToast: () => {
      const step = toast && findStep(logRef.current, toast.id);
      setToast(null);
      return step ? undo(step) : Promise.resolve(false);
    },
  };
}
