import { useCallback, useEffect, useMemo, useState } from "react";
import { loadReview, saveReview } from "../resume/library";
import { changedPlaces, diffResumes, revertAll, revertChange } from "../resume/review";
import { stepLabel } from "../resume/changelog";
import { groupOf } from "./sections";

// Reviewing an agent's changes (resume/review.js): the resume before the
// agent's edit is kept in storage until every change is kept or undone.
// Edits and undos go through the change log (useChangeLog.js): the undo
// toast can take back an agent's edit or an undo, and the review also lists
// the person's own changes from this visit, each with Undo.
// `locked` stops saving the review (an older tab; see safety/stale.js).
export function useReview(id, store, { go, log, locked = false }) {
  const [state, setState] = useState(() => loadReview(id));
  const { resume } = store;
  const { change } = log;
  const changes = useMemo(() => {
    if (!state) return [];
    const kept = new Set(state.kept);
    return diffResumes(state.before, resume).filter((c) => !kept.has(c.key));
  }, [state, resume]);

  // Every change kept or undone: the review is over.
  useEffect(() => {
    if (locked) return;
    if (state && !changes.length) {
      saveReview(id, null);
      setState(null);
    } else if (state) saveReview(id, state);
  }, [state, changes.length, id, locked]);

  const keep = useCallback((keys) => setState((s) => s && { ...s, kept: [...s.kept, ...keys] }), []);
  const revert = (next, text) => change(next, { who: "person", undo: true, text });
  // An edit from a connected agent: review it against the resume as it was
  // before the agent's first unreviewed change.
  const applyAgentEdit = useCallback(
    (next) => {
      setState((s) => s ?? { before: resume, kept: [] });
      change(next, { who: "ai" });
    },
    [resume, change]
  );
  const places = useMemo(() => changedPlaces(changes), [changes]);
  const own = useMemo(() => log.own.map((step) => ({ step, text: stepLabel(step), change: step.changes[0] })), [log.own]);

  return {
    applyAgentEdit,
    places,
    count: changes.length,
    // The review as it is saved, for the tab guard.
    snapshot: () => (state ? JSON.stringify(state) : null),
    reload: (text) => {
      try {
        setState(text ? loadReview(id) : null);
      } catch {
        setState(null);
      }
    },
    panel: {
      changes,
      onKeep: (c) => keep([c.key]),
      onKeepAll: () => keep(changes.map((c) => c.key)),
      onUndo: (c) => revert(revertChange(resume, c), "Change undone"),
      onUndoAll: () => revert(revertAll(resume, changes), "Changes undone"),
      // Opens the part of the resume a change is in.
      onShow: (c) => {
        const [first, second] = c.path;
        go(`write/${groupOf(first === "custom" ? (c.id ?? second) : first, resume.mode)}`);
      },
      // The person's own changes this visit, newest first, each with the first change it made.
      own,
      onUndoOwn: (item) => log.undo(item.step),
    },
  };
}
