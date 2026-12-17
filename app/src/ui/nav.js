import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULT_SECTION, isWriteView, resolveView, sectionOf } from "./registry";

// Which screen is showing, with one browser history entry per screen, so the
// browser's Back button goes to the screen before. The address stays the same
// except for "?start" on the Start screen ("?connect" only opens a visit, so it is taken away).
//
// go("look")                      open a screen (focus moves to its heading)
// go("write")                     back to writing, in the section last used
// go("write/skills", {}, { focus: "keep" })  keep focus where it is (a click on the page)
//
// Moving between screens moves focus to the panel heading (ViewFrame asks
// consumeFocus() when it mounts) and the shell announces the new title.
const KEY = "shortlist";

const addressFor = (view, location) => {
  const search = new URLSearchParams(location.search);
  search.delete("start");
  search.delete("connect");
  if (view === "start") search.set("start", "");
  const text = search.toString().replace(/=(&|$)/g, "$1");
  return `${location.pathname}${text ? `?${text}` : ""}`;
};

const sameAt = (a, b) => a.view === b.view && JSON.stringify(a.params) === JSON.stringify(b.params);

export function readHistoryState(state, section = DEFAULT_SECTION) {
  const entry = state?.[KEY];
  const view = entry && typeof entry.view === "string" ? resolveView(entry.view, section) : null;
  return view ? { view, params: entry.params && typeof entry.params === "object" ? entry.params : {} } : null;
}

export function useNav({ initial = "write", params: initialParams = {}, win = window } = {}) {
  const lastSection = useRef(DEFAULT_SECTION);
  const start = resolveView(initial, lastSection.current) ?? `write/${DEFAULT_SECTION}`;
  const [at, setAt] = useState({ view: start, params: initialParams });
  const current = useRef(at);
  current.current = at;
  const wantFocus = useRef(false);
  // A counter, so listeners can tell one move from the next.
  const [moves, setMoves] = useState(0);

  if (isWriteView(at.view)) lastSection.current = sectionOf(at.view);

  // The first entry carries its own state, so Back can come home to it.
  useEffect(() => {
    win.history.replaceState({ ...win.history.state, [KEY]: { view: current.current.view, params: current.current.params } }, "", addressFor(current.current.view, win.location));
  }, [win]);

  useEffect(() => {
    const onPop = (event) => {
      const next = readHistoryState(event.state, lastSection.current);
      if (!next) return;
      wantFocus.current = true;
      setAt(next);
      setMoves((n) => n + 1);
    };
    win.addEventListener("popstate", onPop);
    return () => win.removeEventListener("popstate", onPop);
  }, [win]);

  const go = useCallback(
    (id, params = {}, { focus = "heading", replace = false } = {}) => {
      const view = resolveView(id, lastSection.current);
      if (!view) return false;
      const next = { view, params };
      const same = sameAt(current.current, next);
      if (!same) {
        const state = { ...win.history.state, [KEY]: next };
        const address = addressFor(view, win.location);
        if (replace) win.history.replaceState(state, "", address);
        else win.history.pushState(state, "", address);
        current.current = next;
        setAt(next);
      }
      wantFocus.current = focus === "heading";
      setMoves((n) => n + 1);
      return true;
    },
    [win]
  );

  // True once per move that asked for focus: the heading that mounts takes it.
  const consumeFocus = useCallback(() => {
    const yes = wantFocus.current;
    wantFocus.current = false;
    return yes;
  }, []);

  return { view: at.view, params: at.params, section: sectionOf(at.view) ?? lastSection.current, moves, go, consumeFocus };
}
