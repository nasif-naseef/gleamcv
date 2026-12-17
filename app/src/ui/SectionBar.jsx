import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useApp } from "./context";
import { isWriteView, sectionsFor } from "./registry";
import { spring } from "./spring";

// Start comes before the sections: the question they all follow from, so it can be answered again.
const START = { id: "start", title: "Start" };

// The section bar: Start, About you, Experience, Skills, Education, More. A
// marker slides behind the one you are on (a spring that can be interrupted,
// squashing a little with speed). The buttons are plain buttons in tab order;
// the current one says aria-current; choosing one moves focus to the new heading, so the next Tab is its first field. On a phone the bar sits at the top of the
// sheet and scrolls sideways.
export default function SectionBar({ hidden = false, follow }) {
  const app = useApp();
  const writing = isWriteView(app.view);
  const SECTIONS = [START, ...sectionsFor(app.resume.mode)];
  const bar = useRef(null);
  const drop = useRef(null);
  const buttons = useRef([]);
  const move = useRef(null);
  const widen = useRef(null);
  const first = useRef(true);

  if (!move.current) {
    move.current = spring(
      (x, v) => {
        const el = drop.current;
        if (!el) return;
        const s = Math.min(Math.abs(v) / 5200, 0.22);
        el.style.transform = `translateX(${x}px) scale(${1 + s}, ${1 - s * 0.55})`;
      },
      { response: 0.4, damping: 0.94 }
    );
    widen.current = spring((w) => drop.current && (drop.current.style.width = `${w}px`), { response: 0.36 });
  }

  const index = app.view === "start" ? 0 : writing ? SECTIONS.findIndex((s) => s.id === app.section) : -1;

  // Slides the marker under the current button.
  const place = (animate) => {
    const button = buttons.current[index];
    if (!button || !drop.current) return;
    drop.current.hidden = false;
    if (animate) {
      move.current.to(button.offsetLeft);
      widen.current.to(button.offsetWidth);
    } else {
      move.current.set(button.offsetLeft);
      widen.current.set(button.offsetWidth);
    }
  };
  useLayoutEffect(() => {
    if (index === -1) {
      if (drop.current) drop.current.hidden = true;
      first.current = true;
      return;
    }
    place(!first.current);
    first.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  // The font arriving, or the window changing, moves the buttons.
  useEffect(() => {
    const again = () => place(false);
    document.fonts?.ready.then(again);
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(again);
    ro?.observe(bar.current);
    return () => ro?.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  // On a phone the bar scrolls: keep the current button in view.
  useEffect(() => {
    buttons.current[index]?.scrollIntoView?.({ inline: "center", block: "nearest", behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [index]);

  // When the bar scrolls sideways, the edge that hides more sections fades.
  const [fade, setFade] = useState("");
  const edges = useCallback(() => {
    const el = bar.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    if (max < 4) return setFade("");
    const x = Math.abs(el.scrollLeft);
    const more = x < max - 4;
    const before = x > 4;
    setFade(more && before ? "both" : more ? "end" : "start");
  }, []);
  useEffect(() => {
    const el = bar.current;
    edges();
    el?.addEventListener("scroll", edges, { passive: true });
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(edges);
    if (el) ro?.observe(el);
    return () => {
      el?.removeEventListener("scroll", edges);
      ro?.disconnect();
    };
  }, [edges, SECTIONS.length]);

  const setBar = useCallback(
    (el) => {
      bar.current = el;
      return follow?.(el);
    },
    [follow]
  );

  return (
    <nav className="dock glass lens" aria-label="Sections" ref={setBar} hidden={hidden} data-fade={fade || undefined}>
      <span className="drop" ref={drop} aria-hidden="true" hidden />
      {SECTIONS.map((section, i) => (
        <button
          key={section.id}
          ref={(el) => (buttons.current[i] = el)}
          type="button"
          aria-current={i === index ? "page" : undefined}
          onClick={() => app.go(section === START ? "start" : `write/${section.id}`)}
        >
          {section.title}
        </button>
      ))}
    </nav>
  );
}
