import { useCallback, useEffect, useMemo, useState } from "react";
import { loadReview, saveReview } from "../resume/library";
import { changedPlaces, diffResumes, revertAll, revertChange } from "../resume/review";
import { groupOf } from "./sections";

// Reviewing an agent's changes (resume/review.js): the resume before the
// agent's edit is kept in storage until every change is kept or undone.
// Undoing a change can itself be undone from the toast, like a removal.
// `locked` stops saving the review (an older tab; see safety/stale.js).
export function useReview(id, store, { go, locked = false }) {
  const [state, setState] = useState(() => loadReview(id));
  const [undone, setUndone] = useState(null); // { label, resume } for the toast
  const { resume, replaceResume } = store;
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
  const revert = useCallback(
    (next, label) => {
      setUndone({ label, resume });
      replaceResume(next);
    },
    [resume, replaceResume]
  );
  const dismissUndone = useCallback(() => setUndone(null), []);
  // An edit from a connected agent: review it against the resume as it was
  // before the agent's first unreviewed change.
  const applyAgentEdit = useCallback(
    (next) => {
      setState((s) => s ?? { before: resume, kept: [] });
      replaceResume(next);
    },
    [resume, replaceResume]
  );
  const places = useMemo(() => changedPlaces(changes), [changes]);

  return {
    applyAgentEdit,
    places,
    count: changes.length,
    undone,
    dismissUndone,
    redo: () => {
      if (undone) replaceResume(undone.resume);
      setUndone(null);
    },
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
    },
  };
}
