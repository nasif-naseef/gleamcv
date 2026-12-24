import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { aiToastText, emptyLog, findStep, ownSteps, record, undoStep } from "../resume/changelog";

// The change log of the open resume, for this visit (resume/changelog.js). Every change to the
// resume is recorded once it is on screen, as the person's unless whoever makes it says otherwise
// with `change(next, meta)`: an AI's edit, an undo, or a copy loaded from another tab (`skip`).
// An AI's step and every undo get the undo toast; its Undo takes back that step only.
// Nothing here is stored: the log starts again when the page loads or another resume opens.
export function useChangeLog(store) {
  const { resume, replaceResume } = store;
  const [log, setLog] = useState(emptyLog);
  const logRef = useRef(log);
  const prev = useRef(resume);
  const pending = useRef(null); // { next, meta }: what the next change on screen is
  const [toast, setToast] = useState(null); // { id, label }: the step the undo toast offers

  useEffect(() => {
    const before = prev.current;
    if (before === resume) return;
    prev.current = resume;
    const meta = pending.current?.next === resume ? pending.current.meta : { who: "person" };
    pending.current = null;
    if (meta.skip) return;
    const next = record(logRef.current, before, resume, meta);
    if (next === logRef.current) return;
    // A new step, not typing added to the last one (or typed back away).
    const added = next.next !== logRef.current.next;
    logRef.current = next;
    setLog(next);
    if (!added) return;
    const step = next.steps.at(-1);
    if (step.who === "ai") setToast({ id: step.id, label: aiToastText(step) });
    else if (step.undo) setToast({ id: step.id, label: meta.text ?? "Change undone" });
  }, [resume]);

  // Puts `next` on screen, recorded with `meta` ({ who, undo, undoes, text, skip }).
  const change = useCallback(
    (next, meta) => {
      pending.current = { next, meta };
      replaceResume(next);
    },
    [replaceResume]
  );

  // Takes back one step. Returns false when everything it changed was changed again since.
  const undo = useCallback(
    (step) => {
      const result = undoStep(resume, step);
      if (!result.done) return false;
      const text = result.partial ? "Undone, except what was changed since" : step.undo ? "Change put back" : "Change undone";
      change(result.resume, { who: "person", undo: true, undoes: step.id, text });
      return true;
    },
    [resume, change]
  );

  const dismissToast = useCallback(() => setToast(null), []);
  const own = useMemo(() => ownSteps(log), [log]);

  return {
    change,
    undo,
    own,
    toast,
    dismissToast,
    // The toast's Undo: false when there was nothing left to take back.
    undoToast: () => {
      const step = toast && findStep(logRef.current, toast.id);
      setToast(null);
      return step ? undo(step) : false;
    },
  };
}
