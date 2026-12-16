// Light or dark. The device decides until a person picks one; the pick is kept
// in localStorage ("shortlist:theme") and shown as data-theme on <html>, which
// tokens.css and the room both read. No pick: no attribute.
import { useCallback, useEffect, useState } from "react";

export const THEME_KEY = "shortlist:theme";

const quiet = (fn, fallback = null) => {
  try {
    return fn();
  } catch {
    return fallback;
  }
};

export const storedScheme = (storage = window.localStorage) => {
  const value = quiet(() => storage.getItem(THEME_KEY));
  return value === "light" || value === "dark" ? value : null;
};

export const deviceScheme = (win = window) => (win.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light");

// What is showing right now.
export const effectiveScheme = (root = document.documentElement, win = window) => {
  const set = root.dataset.theme;
  return set === "light" || set === "dark" ? set : deviceScheme(win);
};

// Applies a pick (or null, to follow the device again) and remembers it.
export function setScheme(value, { root = document.documentElement, storage = window.localStorage } = {}) {
  if (value === "light" || value === "dark") {
    root.dataset.theme = value;
    quiet(() => storage.setItem(THEME_KEY, value));
  } else {
    delete root.dataset.theme;
    quiet(() => storage.removeItem(THEME_KEY));
  }
  syncThemeColor(root);
}

// The browser's own bars follow the room.
export function syncThemeColor(root = document.documentElement) {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", effectiveScheme(root) === "dark" ? "#14181c" : "#dfe7ec");
}

// Run once before the first render.
export function startTheme(root = document.documentElement, storage = window.localStorage) {
  const saved = storedScheme(storage);
  if (saved) root.dataset.theme = saved;
  syncThemeColor(root);
  const query = window.matchMedia?.("(prefers-color-scheme: dark)");
  const onDevice = () => syncThemeColor(root);
  query?.addEventListener?.("change", onDevice);
  return () => query?.removeEventListener?.("change", onDevice);
}

// Light or dark for the editor: { scheme, pick, set, toggle }. `scheme` is what
// shows; `pick` is the person's own choice (null: following the device).
export function useScheme() {
  const [pick, setPick] = useState(() => storedScheme());
  const [device, setDevice] = useState(() => deviceScheme());
  useEffect(() => {
    const query = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!query) return undefined;
    const on = () => setDevice(query.matches ? "dark" : "light");
    query.addEventListener?.("change", on);
    return () => query.removeEventListener?.("change", on);
  }, []);
  const scheme = pick ?? device;
  const set = useCallback((value) => {
    setScheme(value);
    setPick(value);
  }, []);
  // The change crosses the screen as a fade where the browser can do it.
  // Flipping back to what the device shows goes back to following the device,
  // so a later change of the device's theme is not ignored.
  const toggle = useCallback(() => {
    const next = scheme === "dark" ? "light" : "dark";
    const pick = next === device ? null : next;
    const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (document.startViewTransition && !calm) document.startViewTransition(() => set(pick));
    else set(pick);
  }, [scheme, device, set]);
  return { scheme, pick, set, toggle };
}
