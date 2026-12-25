import { useCallback, useEffect, useMemo, useState } from "react";
import { loadReview, saveReview } from "../resume/library";
import { changedPlaces, diffResumes } from "../resume/review";
import { groupOf } from "./sections";

// Reviewing an agent's changes (resume/review.js): the resume before the
// agent's edit is kept in storage until every change is kept or undone.
// Edits and undos go through the change log (useChangeLog.js): the undo
// toast can take back an agent's edit or an undo, and the review screen (and
// Your changes, views/changes.jsx) lists the person's own changes (kept across reloads), each with Undo. Taking a
// change back is done on the review screen (resume/revert.js), so that code
// loads with it.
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
      // Puts `next` (the resume with changes taken back) on screen, as an undo the toast offers again.
      revert: (next, text) => change(next, { who: "person", undo: true, text }),
      // Opens the part of the resume a change is in.
      onShow: (c) => {
        const [first, second] = c.path;
        go(`write/${groupOf(first === "custom" ? (c.id ?? second) : first, resume.mode)}`);
      },
      // The change log's steps, for the person's own changes (loadSteps brings back the saved ones); Undo
      // on one resolves to false when there was nothing left to take back.
      steps: log.steps,
      loadSteps: log.load,
      // False until the saved log is read: Your changes waits for it before it says there are none.
      ready: log.ready,
      onUndoStep: log.undo,
    },
  };
}
