// This browser's localStorage behind the storage interface (store.js). The keys and the saved text are the
// ones the app has always used (resume:v2, resume:v2:<id>, jobs:v1): a value is kept as its JSON text, and
// the version of a key is that text, so data saved before this file existed loads, and saves, as it did.
//
// The calls answer at once (localStorage is synchronous), which the editor needs: it reads the resume before
// its first render. A value whose saved text is not JSON loads as undefined, with its text as the version.
import { isStale, staleAnswer } from "./store";

const parse = (text) => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

// A saved copy: the value is parsed only when asked for (a resume with a photo is megabytes of text).
const copyOf = (text) => (text === null ? null : { version: text, get value() { return parse(text); } });

export function browserStore(storage = window.localStorage, win = typeof window === "undefined" ? null : window) {
  const read = (key) => {
    try {
      return storage.getItem(key);
    } catch {
      return null; // storage the browser blocks reads as empty
    }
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
        return { ok: false, error }; // full, or blocked: a failed save never takes the editor down
      }
      return { ok: true, version: text };
    },

    list() {
      const keys = [];
      try {
        for (let i = 0; i < storage.length; i++) keys.push(storage.key(i));
      } catch {
        // Nothing can be listed from blocked storage.
      }
      return keys.filter((key) => key !== null);
    },

    // The browser tells a tab only of the other tabs' writes (the `storage` event), never of its own.
    watch(key, onChange) {
      if (!win) return () => {};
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
