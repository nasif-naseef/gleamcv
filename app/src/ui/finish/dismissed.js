import { useCallback, useState } from "react";
import { checkDismissedKey } from "../../resume/library";

// The hints a person put away, kept for each resume. A hint's id depends on their words, so
// one comes back only when the words it quoted change.
export const dismissedKey = checkDismissedKey;

function read(id) {
  try {
    const list = JSON.parse(window.localStorage.getItem(dismissedKey(id)) ?? "[]");
    return Array.isArray(list) ? list.filter((x) => typeof x === "string").slice(-200) : [];
  } catch {
    return [];
  }
}

export function useDismissed(id) {
  const [list, setList] = useState(() => read(id));
  const write = useCallback(
    (next) => {
      setList(next);
      try {
        window.localStorage.setItem(dismissedKey(id), JSON.stringify(next.slice(-200)));
      } catch {
        // Not kept: the hint stays put away until this page is closed.
      }
    },
    [id]
  );
  return {
    list,
    dismiss: (hint) => write([...list.filter((x) => x !== hint), hint]),
    restore: () => write([]),
  };
}
