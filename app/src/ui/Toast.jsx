import { useEffect, useRef, useState } from "react";

const SHOW_MS = 6000;
const KEYBOARD_MS = 15000; // a removal made from the keyboard stays longer: Tab to Undo takes a while
const EXIT_MS = 200; // leaves faster than it arrives (400ms)
const SWIPE_DISTANCE = 40; // px down that dismisses
const SWIPE_VELOCITY = 0.11; // px/ms: a quick flick dismisses whatever the distance

// Whether the last thing the person did was a key press, not a pointer.
let byKeyboard = false;
if (typeof window !== "undefined") {
  window.addEventListener("keydown", () => (byKeyboard = true), true);
  window.addEventListener("pointerdown", () => (byKeyboard = false), true);
}

// One toast slot. `item` is { key, text, action?: { label, onClick }, onDismiss }, or null.
// - The countdown pauses while the pointer is over it, while anything inside it
//   has focus, and while the tab is hidden: you cannot undo what you did not see.
// - It can be flicked away downwards, by distance or by speed.
// - A second finger during a drag is ignored.
export default function Toast({ item, label }) {
  const [shown, setShown] = useState(null); // what is on screen, kept while it leaves
  const [leaving, setLeaving] = useState(false);
  const [paused, setPaused] = useState(false);
  const [hidden, setHidden] = useState(() => typeof document !== "undefined" && document.hidden);
  const drag = useRef(null);
  const onDismiss = useRef(null);
  onDismiss.current = item?.onDismiss;

  // A toast is the same toast for as long as its key is the same: the page may
  // hand over a new object on every render, and that must not restart the countdown.
  const itemKey = item ? (item.key ?? "toast") : null;
  const present = itemKey !== null;
  useEffect(() => {
    if (item) setShown(item);
  }, [item]);
  useEffect(() => {
    if (present) {
      setLeaving(false);
      return undefined;
    }
    setLeaving(true);
    const t = setTimeout(() => {
      setShown(null);
      setLeaving(false);
      setPaused(false);
    }, EXIT_MS);
    return () => clearTimeout(t);
  }, [present, itemKey]);

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // The time left is tracked, not restarted, so pausing never gives extra time.
  const remaining = useRef(SHOW_MS);
  useEffect(() => {
    remaining.current = byKeyboard ? KEYBOARD_MS : SHOW_MS;
  }, [itemKey]);
  const running = present && !paused && !hidden;
  useEffect(() => {
    if (!running) return undefined;
    const started = Date.now();
    const t = setTimeout(() => onDismiss.current?.(), remaining.current);
    return () => {
      clearTimeout(t);
      remaining.current = Math.max(0, remaining.current - (Date.now() - started));
    };
  }, [running, itemKey]);

  // Alt+U moves focus to the toast's button, from wherever the keyboard is.
  const actionButton = useRef(null);
  const has = Boolean(shown?.action);
  useEffect(() => {
    if (!has || leaving) return undefined;
    const onKey = (e) => {
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === "u") {
        e.preventDefault();
        actionButton.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [has, leaving]);

  const onPointerDown = (e) => {
    if (drag.current || e.target.closest("button")) return;
    drag.current = { id: e.pointerId, y: e.clientY, t: performance.now(), dy: 0 };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    e.currentTarget.style.transition = "none";
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    const raw = e.clientY - d.y;
    // Upwards there is nowhere to go: a little, with growing resistance.
    d.dy = raw >= 0 ? raw : -Math.sqrt(-raw) * 1.5;
    e.currentTarget.style.transform = `translateY(${d.dy}px)`;
  };
  const onPointerUp = (e) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    drag.current = null;
    const el = e.currentTarget;
    el.style.transition = "";
    const velocity = Math.abs(d.dy) / (performance.now() - d.t);
    el.style.transform = "";
    if (d.dy >= SWIPE_DISTANCE || (d.dy > 0 && velocity > SWIPE_VELOCITY)) {
      el.dataset.swiped = "";
      onDismiss.current?.();
    }
  };

  if (!shown) return null;
  return (
    <div
      className="toast"
      key={shown.key}
      data-leaving={leaving || undefined}
      data-paused={!running || undefined}
      data-toast={label}
      onPointerEnter={(e) => e.pointerType === "mouse" && setPaused(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <span className="toast-text">{shown.text}</span>
      {shown.action && (
        <button type="button" ref={actionButton} className="toast-action" onClick={shown.action.onClick} disabled={leaving} aria-keyshortcuts={shown.action.label === "Undo" ? "Control+Z Meta+Z Alt+U" : "Alt+U"}>
          {shown.action.label}
        </button>
      )}
      <span className="toast-timer" aria-hidden="true" />
    </div>
  );
}
