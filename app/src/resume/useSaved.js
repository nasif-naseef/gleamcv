import { useCallback, useEffect, useRef, useState } from "react";
import { browserStore } from "./browserStore";

// Holds what is saved under `key` in this browser (browserStore.js), and saves it after every change.
//   read() -> { value, version }   called once, before the first render (the editor needs it to draw)
//   returns { value, setValue, saved, cleared }
//     saved: whether the last save took (false: storage is full)
//     cleared(): the key was removed on purpose, so the next save expects nothing there
// A save goes only over the copy this page last read or wrote (store.js): when another tab saved since,
// before the browser told this one, the save is refused and found(stale) is called, as if the browser had
// told it (ui/safety/stale.js: the lock is the options). `locked`: a newer copy is waiting for the person's choice, and nothing is written. The first save
// after it unlocks writes over what is there: they chose this copy ("Keep mine"), or loaded the newer one.
// `blank(value)`: true for an empty value. One nobody has touched, with nothing saved when it was read, is
// not written: opening the editor on a blank page must not look like saved work (a first visit still gets
// its Start screen on reload).
// Pass found and blank as stable functions (a useCallback, or one defined outside the component): a new
// one on each render would save again on each render.
// The writes happen here, in an effect, never in a state updater (StrictMode runs those twice).
export function useSaved(key, read, { locked = false, found } = {}, blank) {
  const [first] = useState(read);
  const [value, setValue] = useState(first.value);
  const [saved, setSaved] = useState(true);
  // The version this page last read or wrote; undefined: the next save writes over whatever is there.
  const held = useRef(first.version);
  useEffect(() => {
    if (locked) {
      held.current = undefined;
      return;
    }
    if (value === first.value && first.version === null && blank?.(value)) return;
    const result = browserStore().save(key, value, { version: held.current });
    if (result.ok) held.current = result.version;
    // A refused stale save is not a full device: the lock says what happened, not "Not saved".
    if (result.stale && found) found(result.stale);
    else setSaved(result.ok);
  }, [first, key, value, locked, found, blank]);
  const cleared = useCallback(() => {
    held.current = null;
  }, []);
  return { value, setValue, saved, cleared };
}
