import { useCallback, useEffect, useRef, useState } from "react";

// On Chrome and Edge a resume can save itself to a file the person picks (the
// File System Access API): the backup file, written again a moment after every
// change. The browser keeps the file handle (in IndexedDB, the only place a
// handle can live), and asks permission again in a new visit; we only ever
// ask when the person presses the button, and say what failed in plain words.
//
// status: "off" | "ok" | "saving" | "needs-permission" | "failed"
export const WRITE_DELAY = 1500;

export const fileSaveSupported = (win = window) => typeof win.showSaveFilePicker === "function";

const reasonOf = (error) => {
  const name = error?.name;
  if (name === "NotAllowedError" || name === "SecurityError") return "the browser did not allow it";
  if (name === "NotFoundError") return "the file has moved or been deleted";
  if (name === "NoModificationAllowedError" || name === "InvalidStateError") return "the file is open in another program";
  if (name === "QuotaExceededError") return "the disk is full";
  return error?.message ? error.message.replace(/\.$/, "") : "something went wrong";
};

// Where file handles are kept between visits: IndexedDB, or memory when that is not there.
// Forget the file the person chose to keep saving to (the link to it; the file stays).
export function forgetFile(win = window) {
  try {
    const request = win.indexedDB?.deleteDatabase("shortlist-files");
    if (request) request.onerror = () => {};
  } catch {
    // Nothing was kept there.
  }
}

export function handleStore(win = window) {
  const memory = new Map();
  const open = () =>
    new Promise((resolve, reject) => {
      if (!win.indexedDB) return reject(new Error("no IndexedDB"));
      const request = win.indexedDB.open("shortlist-files", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("handles");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  const run = async (mode, fn) => {
    const db = await open();
    return new Promise((resolve, reject) => {
      const request = fn(db.transaction("handles", mode).objectStore("handles"));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    }).finally(() => db.close());
  };
  return {
    get: (id) => run("readonly", (s) => s.get(id)).catch(() => memory.get(id) ?? null),
    set: (id, handle) => {
      memory.set(id, handle);
      return run("readwrite", (s) => s.put(handle, id)).catch(() => {});
    },
    delete: (id) => {
      memory.delete(id);
      return run("readwrite", (s) => s.delete(id)).catch(() => {});
    },
  };
}

// The saver for one resume. It does not know about React; useFileSave wraps it.
// `onWrite` runs after each successful write (the last backup date).
export function createFileSaver({ id, store = handleStore(), picker, onChange, onWrite }) {
  let handle = null;
  let state = { status: "off", name: "", error: "", at: null };
  const set = (patch) => {
    state = { ...state, ...patch };
    onChange?.(state);
  };

  async function write(text) {
    if (!handle) return false;
    set({ status: "saving", error: "" });
    try {
      const writable = await handle.createWritable();
      await writable.write(text);
      await writable.close();
      const at = new Date();
      set({ status: "ok", at });
      onWrite?.(at);
      return true;
    } catch (error) {
      set({ status: "failed", error: reasonOf(error) });
      return false;
    }
  }

  // Looks for the file this resume was saving to, without asking anything.
  async function restore() {
    handle = (await store.get(id)) ?? null;
    if (!handle) return set({ status: "off", name: "", error: "" });
    set({ name: handle.name });
    let permission = "prompt";
    try {
      permission = (await handle.queryPermission?.({ mode: "readwrite" })) ?? "prompt";
    } catch {
      permission = "prompt";
    }
    set({ status: permission === "granted" ? "ok" : "needs-permission", error: "" });
  }

  return {
    get state() {
      return state;
    },
    restore,
    write,
    // The person picks a file; it is written at once.
    async choose(suggestedName, text) {
      try {
        const picked = await picker({
          suggestedName,
          types: [{ description: "GleamCV backup", accept: { "application/json": [".json"] } }],
        });
        handle = picked;
        await store.set(id, picked);
        set({ name: picked.name, status: "ok", error: "" });
      } catch (error) {
        // Closing the picker is not a failure.
        if (error?.name === "AbortError") return false;
        set({ status: "failed", error: reasonOf(error) });
        return false;
      }
      return write(text);
    },
    // Called from a button press: the browser may ask the person once more.
    async allow(text) {
      if (!handle) return false;
      try {
        const answer = await handle.requestPermission?.({ mode: "readwrite" });
        if (answer && answer !== "granted") {
          set({ status: "needs-permission", error: "" });
          return false;
        }
      } catch (error) {
        set({ status: "failed", error: reasonOf(error) });
        return false;
      }
      return write(text);
    },
    async stop() {
      handle = null;
      await store.delete(id);
      set({ status: "off", name: "", error: "", at: null });
    },
  };
}

// Saving the open resume to a file. `read()` gives { filename, text } for the
// backup as it is now; changes are written WRITE_DELAY after the last one.
export function useFileSave({ id, version, read, onWrite, win = window, store }) {
  const [state, setState] = useState({ status: "off", name: "", error: "", at: null });
  const readRef = useRef(read);
  readRef.current = read;
  const saver = useRef(null);

  useEffect(() => {
    if (!fileSaveSupported(win)) return undefined;
    let live = true;
    const made = createFileSaver({
      id,
      store: store ?? handleStore(win),
      picker: (options) => win.showSaveFilePicker(options),
      onChange: (next) => live && setState(next),
      onWrite,
    });
    saver.current = made;
    made.restore();
    return () => {
      live = false;
      saver.current = null;
    };
    // The saver belongs to one resume.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, win]);

  // Every change, a moment later.
  const active = state.status === "ok" || state.status === "saving";
  useEffect(() => {
    if (!active) return undefined;
    const timer = setTimeout(() => saver.current?.write(readRef.current().text), WRITE_DELAY);
    return () => clearTimeout(timer);
  }, [version, active]);

  const choose = useCallback(() => {
    const { filename, text } = readRef.current();
    return saver.current?.choose(filename, text);
  }, []);
  const allow = useCallback(() => saver.current?.allow(readRef.current().text), []);
  const retry = useCallback(() => saver.current?.write(readRef.current().text), []);
  const stop = useCallback(() => saver.current?.stop(), []);
  return { supported: fileSaveSupported(win), ...state, choose, allow, retry, stop };
}
