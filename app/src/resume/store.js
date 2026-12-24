// The storage interface (docs/plans/2026-12-23-engine-ideas.md, step 3). Whatever holds a resume (this
// browser's localStorage, a live session on the server, later a file on disk) is reached through a store
// with the same calls:
//
//   load(key)                      -> { value, version }, or null when nothing is saved under key
//   save(key, value, { version })  -> { ok: true, version }                    written; keep the new version
//                                     { ok: false, stale: { version, value } } the saved copy changed since
//                                                                              `version` was read: nothing written
//                                     { ok: false, error }                     it could not be written (storage full)
//                                     A save that names no version writes over whatever is there.
//   list()                         -> the keys it holds
//   watch(key, onChange)           -> stop(); onChange({ value, version }) when a save under key is heard
//                                     (in the browser, another tab's), onChange(null) when it was removed
//
// A version belongs to its store: the browser's is the saved text itself (so nothing new is kept beside the
// data, and copies saved before this existed have one), a live session's counts its saves from 1
// (hosted/src/store.js). Callers keep the version they were given and hand it back; they never build one.
// The version of "nothing saved" is null. This file is plain JS with no imports and no browser globals: the
// hosted Worker bundles it too.

// Whether a save made on the copy read at `expected` would write over a newer one. A save that names no
// version (undefined) is never stale.
export const isStale = (expected, current) => expected !== undefined && expected !== current;

// What a store answers when a save is stale: the copy that is saved now, for the caller to merge or show.
export const staleAnswer = (version, value) => ({ ok: false, stale: { version, value } });

// One key in a store, remembering the version this page last read or wrote there, so that saving over a copy
// another tab (or agent) changed since is refused rather than done. For stores whose calls answer at once.
//   copy.save(value)       a checked save: refused (stale) when the saved copy is not the one last held
//   copy.overwrite(value)  writes over whatever is there (the person chose to keep this copy)
//   copy.cleared()         the key was removed on purpose: the next save expects nothing there
export function heldCopy(store, key, version = null) {
  let held = version;
  const keep = (result) => {
    if (result.ok) held = result.version;
    return result;
  };
  return {
    save: (value) => keep(store.save(key, value, { version: held })),
    overwrite: (value) => keep(store.save(key, value)),
    cleared: () => {
      held = null;
    },
    version: () => held,
  };
}
