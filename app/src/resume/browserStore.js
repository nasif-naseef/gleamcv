// This browser's localStorage behind the storage interface (store.js). The keys and the saved text are the
// ones the app has always used (resume:v2, resume:v2:<id>, jobs:v1): a value is kept as its JSON text, and
// the version of a key is that text, so data saved before this file existed loads, and saves, as it did.
//
// The calls answer at once (localStorage is synchronous), which the editor needs: it reads the resume before
// its first render. A value whose saved text is not JSON loads as undefined, with its text as the version.
//
// A change log (LOG_PREFIX + a resume's id, changelogStore.js) only helps undo, so it gives way: a save of
// anything else that finds the device full removes every change log and tries once more.
import { isStale, staleAnswer } from "./store";

export const LOG_PREFIX = "shortlist:log:";
const isLog = (key) => key.startsWith(LOG_PREFIX);

// JSON text to a value, or undefined when it is not JSON.
export const parse = (text) => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

// A saved copy: the value is parsed only when asked for (a resume with a photo is megabytes of text).
const copyOf = (text) => (text === null ? null : { version: text, get value() { return parse(text); } });

export function browserStore(storage = window.localStorage, win = window) {
  const read = (key) => {
    try {
      return storage.getItem(key);
    } catch {
      return null; // storage the browser blocks reads as empty
    }
  };
  const list = () => {
    const keys = [];
    try {
      for (let i = 0; i < storage.length; i++) keys.push(storage.key(i));
    } catch {
      // Nothing can be listed from blocked storage.
    }
    return keys.filter((key) => key !== null);
  };
  return {
    load: (key) => copyOf(read(key)),

    save(key, value, { version } = {}) {
      const current = read(key);
      const text = JSON.stringify(value);
      // Another tab that saved the very same copy changed nothing this one would lose.
      if (isStale(version, current) && current !== text) return staleAnswer(current, copyOf(current)?.value);
      try {
        storage.setItem(key, text);
      } catch (error) {
        // Full, or blocked: a failed save never takes the editor down.
        const logs = isLog(key) ? [] : list().filter(isLog);
        if (!logs.length) return { ok: false, error };
        try {
          for (const log of logs) storage.removeItem(log);
          storage.setItem(key, text);
        } catch (again) {
          return { ok: false, error: again };
        }
      }
      return { ok: true, version: text };
    },

    list,

    // The browser tells a tab only of the other tabs' writes (the `storage` event), never of its own.
    watch(key, onChange) {
      const heard = (event) => {
        if (event.storageArea && event.storageArea !== storage) return;
        // key === null: the other tab cleared everything.
        if (event.key !== null && event.key !== key) return;
        onChange(event.key === null ? null : copyOf(event.newValue));
      };
      win.addEventListener("storage", heard);
      return () => win.removeEventListener("storage", heard);
    },
  };
}
