import { useCallback, useEffect, useRef, useState } from "react";
import { applyFit, fitToPage } from "../../looks/fit";
import { measureLayout } from "./measure";

const WORDS = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const PAGES = ["", "One page", "Two pages", "Three pages", "Four pages"];
export const countWords = (n) => WORDS[n] ?? String(n);

// What the page count says and what could be done about it.
//   { state: "fits" | "over" | "stuck" | "unknown", pages, lines, say, change }
// It measures only when the page is more than one page (the stage already knows), and after a
// pause in editing. `fit()` applies the change and offers one undo; it never runs by itself.
export function useFit(app, { measure = measureLayout, wait = 250 } = {}) {
  const { resume, pages } = app;
  const [found, setFound] = useState(null); // { pages, lines, change } for the resume it was measured on
  const measured = useRef(null);
  const [undo, setUndo] = useState(null); // the theme values before the last fit

  useEffect(() => {
    if (pages <= 1) {
      setFound(null);
      return undefined;
    }
    let live = true;
    const timer = setTimeout(async () => {
      try {
        const now = await measure(resume);
        const change = await fitToPage(resume, async (r) => (await measure(r)).pages);
        if (live) {
          measured.current = resume;
          setFound({ pages: now.pages, lines: now.lines, change });
        }
      } catch {
        if (live) setFound({ pages, lines: 0, change: null });
      }
    }, wait);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [resume, pages, measure, wait]);

  const fit = useCallback(() => {
    if (!found?.change) return;
    const before = Object.fromEntries(Object.keys(found.change).map((k) => [k, resume.theme[k]]));
    app.setTheme(found.change);
    const back = () => {
      app.setTheme(before);
      setUndo(null);
    };
    setUndo({ back, change: found.change });
    app.toast("Fitted to fewer pages.", { label: "Undo", onClick: back });
  }, [app, found, resume.theme]);

  // Any other change to the look after a fit makes its undo stale.
  useEffect(() => {
    if (undo && Object.keys(undo.change).some((k) => resume.theme[k] !== undo.change[k])) setUndo(null);
  }, [resume.theme, undo]);

  let state = "fits";
  let say = "Fits one page";
  if (pages > 1) {
    if (!found) {
      state = "unknown";
      say = PAGES[pages] ?? `${pages} pages`;
    } else if (found.change) {
      state = "over";
      say = pages === 2 && found.lines > 0 && found.lines <= 12 ? `${countWords(found.lines)} ${found.lines === 1 ? "line" : "lines"} over. Fit to one page?` : `${PAGES[pages] ?? `${pages} pages`}. Fit to ${pages === 2 ? "one page" : "fewer pages"}?`;
    } else {
      state = "stuck";
      say = `${PAGES[pages] ?? `${pages} pages`}. The text would get too small to fit fewer.`;
    }
  }
  return { state, pages, say, lines: found?.lines ?? 0, change: found?.change ?? null, fit, undo: undo?.back ?? null };
}
export { applyFit };
