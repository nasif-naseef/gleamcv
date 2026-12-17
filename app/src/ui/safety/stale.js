import { useCallback, useEffect, useRef, useState } from "react";

// Two tabs of the same editor. When another tab saves a different copy of
// something this tab holds, this tab stops saving it (otherwise the older copy
// would overwrite the newer one the next time anyone typed) and says so. The
// person picks "Load the newer one" or "Keep mine".
//
//   const lock = useStaleLock(storageKey);          // before the thing that saves
//   const store = useResume(storageKey, { locked: lock.locked });
//   lock.bind({ current: () => JSON.stringify(store.resume), load: (text) => ... });
//
// The browser fires `storage` only in the other tabs, so a tab never reacts to
// its own writes. Copies that are the same as this tab's are ignored.
export function useStaleLock(key, win = window) {
  const [newer, setNewer] = useState(null); // { text } of the copy another tab saved
  const impl = useRef({ current: () => null, load: () => {} });
  const keyRef = useRef(key);
  keyRef.current = key;

  useEffect(() => {
    setNewer(null);
    const onStorage = (event) => {
      if (event.storageArea && event.storageArea !== win.localStorage) return;
      // key === null: the other tab cleared everything.
      if (event.key !== null && event.key !== keyRef.current) return;
      const text = event.key === null ? null : event.newValue;
      if (text !== null && text === impl.current.current()) return;
      setNewer({ text });
    };
    win.addEventListener("storage", onStorage);
    return () => win.removeEventListener("storage", onStorage);
  }, [key, win]);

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
  return { locked: newer !== null, newer, bind, loadNewer, keepMine };
}
