import { useCallback, useState } from "react";
import { checkDismissedKey } from "../../resume/library";
import { browserStore } from "../../resume/browserStore";

// The hints a person put away, kept for each resume. A hint's id depends on their words, so
// one comes back only when the words it quoted change.
export const dismissedKey = checkDismissedKey;

function read(id) {
  const list = browserStore().load(dismissedKey(id))?.value;
  return Array.isArray(list) ? list.filter((x) => typeof x === "string").slice(-200) : [];
}

export function useDismissed(id) {
  const [list, setList] = useState(() => read(id));
  const write = useCallback(
    (next) => {
      setList(next);
      // Not kept when storage is full: the hint stays put away until this page is closed.
      browserStore().save(dismissedKey(id), next.slice(-200));
    },
    [id]
  );
  return {
    list,
    dismiss: (hint) => write([...list.filter((x) => x !== hint), hint]),
    restore: () => write([]),
  };
}
