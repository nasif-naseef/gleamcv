import { useEffect, useRef, useState } from "react";
import LookThumb from "./LookThumb";

export const COLUMNS = 3;

// The templates as a group of radio buttons you can move through with the arrow keys.
export default function LookGrid({ entries, selected, onPick, base, live, content }) {
  const grid = useRef(null);
  const items = useRef([]);
  const [thumb, setThumb] = useState(120);
  const stop = entries.some((e) => e.id === selected) ? selected : entries[0].id;
  useEffect(() => {
    const el = grid.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const size = () => {
      const first = el.firstElementChild;
      if (first) setThumb(Math.max(60, Math.floor(first.getBoundingClientRect().width)));
    };
    const ro = new ResizeObserver(size);
    ro.observe(el);
    size();
    return () => ro.disconnect();
  }, []);
  const move = (e, at) => {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: COLUMNS, ArrowUp: -COLUMNS }[e.key];
    const to = e.key === "Home" ? 0 : e.key === "End" ? entries.length - 1 : step === undefined ? null : Math.min(entries.length - 1, Math.max(0, at + (document.dir === "rtl" && Math.abs(step) === 1 ? -step : step)));
    if (to === null) return;
    e.preventDefault();
    items.current[to]?.focus();
    onPick(entries[to].id);
  };
  return (
    <div className="look-box" style={{ "--thumb": thumb }}>
    <div className="look-grid" role="radiogroup" aria-label="Templates" ref={grid}>
      {entries.map((entry, i) => {
        const on = entry.id === selected;
        return (
          <button
            key={entry.key ?? entry.id}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={entry.id === stop ? 0 : -1}
            ref={(el) => (items.current[i] = el)}
            className="look-card press"
            onClick={() => onPick(entry.id)}
            onKeyDown={(e) => move(e, i)}
            title={entry.summary || undefined}
          >
            <LookThumb resume={on ? live : base} template={entry.id} content={content} />
            <span className="look-name">{entry.name}</span>
            {entry.summary && <span className="visually-hidden">{`. ${entry.summary}`}</span>}
          </button>
        );
      })}
    </div>
    </div>
  );
}

