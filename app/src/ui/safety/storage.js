// When the browser will not let the page keep anything (private modes,
// blocked site data), the editor still works: the data layer runs on a copy in
// memory and the page says so plainly. It is installed once, before anything
// reads storage, by putting the memory copy where window.localStorage was.

// A Storage that lives in memory (and is gone when the tab closes).
export function memoryStorage() {
  const map = new Map();
  return {
    get length() {
      return map.size;
    },
    key: (i) => [...map.keys()][i] ?? null,
    getItem: (k) => (map.has(String(k)) ? map.get(String(k)) : null),
    setItem: (k, v) => void map.set(String(k), String(v)),
    removeItem: (k) => void map.delete(String(k)),
    clear: () => map.clear(),
  };
}

const PROBE = "shortlist:probe";

// "ok" (it keeps things), "full" (it works but has no room: the data layer
// already reports that), or "blocked" (it throws, or is not there at all).
export function storageState(win = window) {
  try {
    const storage = win.localStorage;
    storage.setItem(PROBE, "1");
    storage.removeItem(PROBE);
    return "ok";
  } catch (error) {
    return error?.name === "QuotaExceededError" || error?.code === 22 ? "full" : "blocked";
  }
}

// Returns { blocked }. When blocked, window.localStorage is replaced by memory.
export function installStorageFallback(win = window) {
  // A browser that blocks site data blocks the session's copy too: reading it throws, which would
  // stop the page before it draws. It gets a memory copy as well.
  try {
    win.sessionStorage.getItem(PROBE);
  } catch {
    try {
      Object.defineProperty(win, "sessionStorage", { configurable: true, value: memoryStorage() });
    } catch {
      // The property cannot be replaced.
    }
  }
  const state = storageState(win);
  if (state !== "blocked") return { blocked: false, state };
  const memory = memoryStorage();
  try {
    Object.defineProperty(win, "localStorage", { configurable: true, value: memory });
  } catch {
    // The property cannot be replaced: nothing more can be done.
  }
  return { blocked: true, state };
}
