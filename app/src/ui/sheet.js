import { useCallback, useEffect, useRef, useState } from "react";
import { spring } from "./spring";
import { SHEET_QUERY } from "./layout";

// On a phone the panel is a sheet with three heights, dragged by its handle:
// tall (the panel's top is under the bar), half, and low (just the handle and
// the section bar show). The sheet is moved with one CSS variable, --y, set on
// the panel and the section bar only (never on <html>, which would restyle the
// whole page for every frame of a drag).
export { SHEET_QUERY };
export const SHEET_NAMES = ["Tall", "Middle", "Low"];
// The middle height is 40% down; Look opens higher (26%) so a row of templates and the colours fit under the page.
export const MIDDLE = 0.4;
export const MIDDLE_HIGH = 0.26;
const stopsFor = (height, middle = MIDDLE) => [0, height * middle, height * 0.66];

export function usePhoneSheet() {
  const els = useRef(new Set());
  const [phone, setPhone] = useState(() => window.matchMedia?.(SHEET_QUERY).matches === true);
  // Half height; on a screen too short for that (a phone on its side) the writing comes first.
  const [stop, setStopState] = useState(() => (window.matchMedia?.("(max-height: 500px)").matches ? 0 : 1));
  const middle = useRef(MIDDLE);
  const drag = useRef(null);
  const motion = useRef(null);
  if (!motion.current) {
    motion.current = spring(
      (y) => els.current.forEach((el) => el.style.setProperty("--y", `${y}px`)),
      { response: 0.4, damping: 0.9 }
    );
  }
  const current = useRef(stop);
  current.current = stop;

  useEffect(() => {
    const query = window.matchMedia?.(SHEET_QUERY);
    if (!query) return undefined;
    const on = () => setPhone(query.matches);
    query.addEventListener?.("change", on);
    return () => query.removeEventListener?.("change", on);
  }, []);

  // Keep the sheet at its stop when the screen is turned or resized.
  useEffect(() => {
    if (!phone) return undefined;
    const place = () => motion.current.set(stopsFor(window.innerHeight, middle.current)[current.current]);
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [phone]);
  useEffect(() => () => motion.current.stop(), []);

  // Elements that move with the sheet register here (a ref callback).
  // (React 19 ref callbacks may return their cleanup.)
  const follow = useCallback((el) => {
    if (!el) return undefined;
    els.current.add(el);
    el.style.setProperty("--y", `${motion.current.value ?? stopsFor(window.innerHeight, middle.current)[current.current]}px`);
    return () => els.current.delete(el);
  }, []);

  const setStop = useCallback((index, velocity, high) => {
    if (high !== undefined) middle.current = high ? MIDDLE_HIGH : MIDDLE;
    const next = Math.max(0, Math.min(2, index));
    setStopState(next);
    current.current = next;
    motion.current.to(stopsFor(window.innerHeight, middle.current)[next], velocity);
  }, []);

  // Dragging the handle: follows the finger, then settles on the nearest stop,
  // with a little of the finger's speed carried on.
  const handle = {
    onPointerDown(e) {
      if (!phone) return;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      drag.current = { y: e.clientY, from: motion.current.value ?? 0, t: e.timeStamp, last: e.clientY, v: 0 };
    },
    onPointerMove(e) {
      const d = drag.current;
      if (!d) return;
      d.v = ((e.clientY - d.last) / Math.max(1, e.timeStamp - d.t)) * 1000;
      d.last = e.clientY;
      d.t = e.timeStamp;
      motion.current.set(Math.max(-12, d.from + e.clientY - d.y));
    },
    onPointerUp(e) {
      const d = drag.current;
      if (!d) return;
      drag.current = null;
      // A tap, not a drag: lift a low sheet, step a half one up, bring a tall one back to half.
      if (Math.abs(e.clientY - d.y) < 8) {
        setStop(current.current === 1 ? 0 : 1);
        return;
      }
      const stops = stopsFor(window.innerHeight, middle.current);
      const aim = motion.current.value + d.v * 0.16;
      const nearest = stops.reduce((best, y, i) => (Math.abs(y - aim) < Math.abs(stops[best] - aim) ? i : best), 0);
      setStop(nearest, d.v);
    },
    onPointerCancel() {
      drag.current = null;
      setStop(current.current);
    },
    // The keyboard: arrows and Home or End pick a height, Enter or Space steps to the next.
    onKeyDown(e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setStop((stop + 1) % 3);
        return;
      }
      const to = { ArrowUp: stop - 1, ArrowDown: stop + 1, Home: 0, End: 2, PageUp: stop - 1, PageDown: stop + 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      setStop(to);
    },
  };
  return { phone, stop, setStop, follow, handle };
}

// On a phone the on-screen keyboard covers the bottom of the sheet. While a field in the panel is
// focused, --kb (the keyboard's height) lifts the panel's bottom edge above it, the field scrolls
// into the middle of what is left, and a sheet too short to type in goes up to tall.
export const MIN_ROOM = 190;
export function useKeyboardLift({ phone, stop, setStop, scroll }) {
  const state = useRef({ stop, setStop });
  state.current = { stop, setStop };
  useEffect(() => {
    const vv = window.visualViewport;
    if (!phone || !vv) return undefined;
    const root = document.documentElement;
    const field = () => {
      const el = document.activeElement;
      return el && scroll.current?.contains(el) && el.matches?.("input, textarea, select, [contenteditable]") ? el : null;
    };
    const lift = () => {
      const kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      const el = field();
      root.style.setProperty("--kb", kb > 80 && el ? `${kb}px` : "0px");
      if (kb <= 80 || !el) return;
      const panel = scroll.current;
      const room = panel.getBoundingClientRect().height;
      if (room < MIN_ROOM && state.current.stop !== 0) {
        state.current.setStop(0);
        return;
      }
      el.scrollIntoView?.({ block: "center", behavior: "auto" });
    };
    const settle = () => setTimeout(lift, 60);
    vv.addEventListener("resize", lift);
    document.addEventListener("focusin", settle);
    document.addEventListener("focusout", settle);
    return () => {
      vv.removeEventListener("resize", lift);
      document.removeEventListener("focusin", settle);
      document.removeEventListener("focusout", settle);
      root.style.removeProperty("--kb");
    };
  }, [phone, scroll]);
}
