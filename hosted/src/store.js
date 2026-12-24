// A live session's resume behind the storage interface (app/src/resume/store.js), so the check an agent's
// edit goes through ("the person changed it since you read it") is the same one the editor's saves in the
// browser go through. One key, "resume". Its version counts the saves from 1, the version the page's start
// gives it.
//
// The store works on the session record the Durable Object loaded (live.js), and changes it in place; the
// object writes the record back with its other fields (when the page was last active, the agent, the ask).
// The pages hear of a save over their sockets, which the object sends; watch here hears the saves made
// through this same store, while the record is in hand.
import { isStale, staleAnswer } from "../../app/src/resume/store.js";

export const RESUME_KEY = "resume";

export function sessionStore(session) {
  const watchers = new Set();
  return {
    load: (key) => (key === RESUME_KEY && session ? { value: session.resume, version: session.version } : null),

    // The agent's edit names the version it read; the page's own edits name none (the page holds the
    // person's copy, and shows each agent edit there for them to keep or undo).
    save(key, value, { version } = {}) {
      if (key !== RESUME_KEY || !session) return { ok: false, error: new Error(`A live session keeps only "${RESUME_KEY}".`) };
      if (isStale(version, session.version)) return staleAnswer(session.version, session.resume);
      session.resume = value;
      session.version += 1;
      const copy = { value, version: session.version };
      for (const onChange of watchers) onChange(copy);
      return { ok: true, version: session.version };
    },

    list: () => (session ? [RESUME_KEY] : []),

    watch(key, onChange) {
      if (key !== RESUME_KEY) return () => {};
      watchers.add(onChange);
      return () => watchers.delete(onChange);
    },
  };
}
