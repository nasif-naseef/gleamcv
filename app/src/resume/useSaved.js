import { useEffect, useRef, useState } from "react";

// Saves `value` through `copy` (store.js heldCopy) after every change, and says whether the last save took.
// A save goes only over the copy this page last read or wrote: when another tab saved since, before the
// browser told this one, the save is refused and onStale(stale) is called, as if the browser had told it.
// `locked`: a newer copy is waiting for the person's choice, and nothing is written. The first save after
// it unlocks writes over what is there: they chose this copy ("Keep mine"), or loaded the newer one.
// `skip(value)`: true for a value that is not written (an untouched blank resume on a first visit).
// The writes happen here, in an effect, never in a state updater (StrictMode runs those twice).
export function useSaved(copy, value, { locked = false, onStale, skip } = {}) {
  const [saved, setSaved] = useState(true);
  const wasLocked = useRef(locked);
  const latest = useRef({ onStale, skip });
  latest.current = { onStale, skip };
  useEffect(() => {
    if (locked) {
      wasLocked.current = true;
      return;
    }
    if (latest.current.skip?.(value)) return;
    const result = wasLocked.current ? copy.overwrite(value) : copy.save(value);
    wasLocked.current = false;
    // A refused stale save is not a full device: the lock says what happened, not "Not saved".
    if (result.stale && latest.current.onStale) latest.current.onStale(result.stale);
    else setSaved(result.ok);
  }, [copy, value, locked]);
  return saved;
}
