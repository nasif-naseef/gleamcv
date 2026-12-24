import { useCallback, useEffect, useRef, useState } from "react";
import { browserStore } from "../../resume/browserStore";

// Two tabs of the same editor. When another tab saves a different copy of
// something this tab holds, this tab stops saving it (otherwise the older copy
// would overwrite the newer one the next time anyone typed) and says so. The
// person picks "Load the newer one" or "Keep mine".
//
//   const lock = useStaleLock(storageKey);          // before the thing that saves
//   const store = useResume(storageKey, { locked: lock.locked, onStale: lock.found });
//   lock.bind({ current: () => JSON.stringify(store.resume), load: (text) => ... });
//
// The browser fires `storage` only in the other tabs, so a tab never reacts to
// its own writes (browserStore.js watch). Copies that are the same as this tab's
// are ignored. A save this tab tried that the store refused because the saved
// copy changed since (useSaved.js) locks it the same way: pass `found` as onStale.
// In this store a copy's version is its saved text.
export function useStaleLock(key, win = window) {
  const [newer, setNewer] = useState(null); // { text } of the copy another tab saved
  const impl = useRef({ current: () => null, load: () => {} });

  useEffect(() => {
    setNewer(null);
    // null: removed, or the other tab cleared everything.
    return browserStore(win.localStorage, win).watch(key, (copy) => {
      const text = copy ? copy.version : null;
      if (text !== null && text === impl.current.current()) return;
      setNewer({ text });
    });
  }, [key, win]);

  // The store refused a save: the saved copy ({ version }) is not the one this tab last held.
  const found = useCallback((stale) => setNewer({ text: stale?.version ?? null }), []);

  const bind = useCallback((next) => {
    impl.current = next;
  }, []);
  // The other tab's copy replaces this tab's, and saving starts again.
  const loadNewer = useCallback(() => {
    setNewer((n) => {
      if (n) impl.current.load(n.text);
      return null;
    });
  }, []);
  // This tab's copy stays; saving starts again and writes it over the other.
  const keepMine = useCallback(() => setNewer(null), []);
  return { locked: newer !== null, newer, bind, loadNewer, keepMine, found };
}
