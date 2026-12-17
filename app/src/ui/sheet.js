import { useCallback, useEffect, useRef, useState } from "react";
import { spring } from "./spring";
import { SHEET_QUERY } from "./layout";

// On a phone the panel is a sheet with three heights, dragged by its handle:
// tall (the panel's top is under the bar), half, and low (just the handle and
// the section bar show). The sheet is moved with one CSS variable, --y, set on
// the panel and the section bar only (never on <html>, which would restyle the
// whole page for every frame of a drag).
export { SHEET_QUERY };
// A screen this short (a phone on its side, or a page at 200% zoom) has no room for a page above the writing:
// the writing comes first.
export const SHORT_QUERY = "(max-height: 500px)";
export const isShort = () => window.matchMedia?.(SHORT_QUERY).matches === true;
export const SHEET_NAMES = ["Tall", "Middle", "Low"];
// The middle height is 40% down; Look opens higher (23%) so a row of templates and the colours fit under the page.
export const MIDDLE = 0.4;
export const MIDDLE_HIGH = 0.23;
const stopsFor = (height, middle = MIDDLE) => [0, height * middle, height * 0.66];

export function usePhoneSheet() {
  const els = useRef(new Set());
  const [phone, setPhone] = useState(() => window.matchMedia?.(SHEET_QUERY).matches === true);
  // Half height; on a screen too short for that (a phone on its side) the writing comes first.
  const [stop, setStopState] = useState(() => (isShort() ? 0 : 1));
  const middle = useRef(MIDDLE);
  // While the keyboard is up the sheet may sit this many pixels higher than its stop, so a field has room.
  const lifted = useRef(0);
  const restY = () => Math.max(0, stopsFor(window.innerHeight, middle.current)[current.current] - lifted.current);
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

  // A window that becomes too short to hold a page above the writing opens the sheet fully.
  useEffect(() => {
    const short = window.matchMedia?.(SHORT_QUERY);
    if (!short) return undefined;
    const on = () => short.matches && setStop(0);
    short.addEventListener?.("change", on);
    return () => short.removeEventListener?.("change", on);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the sheet at its stop when the screen is turned or resized.
  useEffect(() => {
    if (!phone) return undefined;
    const place = () => motion.current.set(restY());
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
    lifted.current = 0;
    if (high !== undefined) middle.current = high ? MIDDLE_HIGH : MIDDLE;
    const next = Math.max(0, Math.min(2, index));
    setStopState(next);
    current.current = next;
    motion.current.to(stopsFor(window.innerHeight, middle.current)[next], velocity);
  }, []);

  // For typing: raises the sheet above its stop until the writing area (now `room` pixels tall) would be
  // `want` tall once the sheet has settled. With no arguments it puts the sheet back. It only ever grows
  // while typing, so the sheet does not shift under the person's fingers.
  const lift = useCallback((room, want) => {
    if (room === undefined) {
      if (lifted.current === 0) return;
      lifted.current = 0;
    } else {
      const settled = room + ((motion.current.value ?? restY()) - restY());
      const extra = lifted.current + Math.ceil(want - settled);
      if (extra <= lifted.current) return;
      lifted.current = extra;
    }
    motion.current.to(restY());
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
  return { phone, stop, setStop, lift, follow, handle };
}

// On a phone the on-screen keyboard covers the bottom of the sheet. While a field in the panel is
// focused, --kb (the keyboard's height) lifts the panel's bottom edge above it, the footer steps aside
// (data-typing on <html>), the sheet rises just far enough for the field to have room, and the field
// scrolls into the middle of what is left. The page above stays in sight: the sheet is never sent to tall
// for this. The same holds when the browser shrinks the page itself instead of covering it.
export const MIN_ROOM = 170;
export function useKeyboardLift({ phone, lift, scroll }) {
  const state = useRef({ lift });
  state.current = { lift };
  useEffect(() => {
    const vv = window.visualViewport;
    if (!phone || !vv) return undefined;
    const root = document.documentElement;
    let base = window.innerHeight;
    const field = () => {
      const el = document.activeElement;
      return el && scroll.current?.contains(el) && el.matches?.("input, textarea, select, [contenteditable]") ? el : null;
    };
    const check = () => {
      const el = field();
      if (!el) base = window.innerHeight;
      const kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      const open = Boolean(el) && (kb > 80 || base - window.innerHeight > 80);
      root.style.setProperty("--kb", kb > 80 && el ? `${kb}px` : "0px");
      root.toggleAttribute("data-typing", open);
      if (!open) {
        state.current.lift();
        return;
      }
      const room = scroll.current.getBoundingClientRect().height;
      if (room < MIN_ROOM) state.current.lift(room, MIN_ROOM);
      el.scrollIntoView?.({ block: "center", behavior: "auto" });
    };
    const settle = () => setTimeout(check, 60);
    vv.addEventListener("resize", check);
    window.addEventListener("resize", settle);
    document.addEventListener("focusin", settle);
    document.addEventListener("focusout", settle);
    return () => {
      vv.removeEventListener("resize", check);
      window.removeEventListener("resize", settle);
      document.removeEventListener("focusin", settle);
      document.removeEventListener("focusout", settle);
      root.style.removeProperty("--kb");
      root.removeAttribute("data-typing");
    };
  }, [phone, scroll]);
}
