// Shared motion vocabulary. CSS uses the same curves as custom properties
// (see :root in ui/tokens.css and the other stylesheets in ui/); these are for the Web Animations API.

// Strong ease-out: instant response, soft landing. Enter/exit and feedback.
export const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";
// Strong ease-in-out: for things that move from one place to another on screen.
export const EASE_IN_OUT = "cubic-bezier(0.77, 0, 0.175, 1)";

export function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
}

// A click fired by Enter/Space has detail 0. Keyboard-initiated actions are
// never animated: they repeat often and animation makes them feel laggy.
export const fromKeyboard = (event) => event?.detail === 0;

// Element.animate is missing in jsdom and very old browsers: animate only when
// we can, and always leave the element in its final state.
export const canAnimate = (el) => Boolean(el && typeof el.animate === "function");

// FLIP: given rects captured before a re-render, slide each element from where
// its content used to be to where it is now. `pairs` is [[element, oldTop], ...].
export function flip(pairs, { duration = 260, easing = EASE_IN_OUT } = {}) {
  for (const [el, oldTop] of pairs) {
    if (!canAnimate(el) || oldTop == null) continue;
    const dy = oldTop - el.getBoundingClientRect().top;
    if (Math.abs(dy) < 1) continue;
    if (reducedMotion()) {
      // No movement; a brief opacity settle still says "this changed".
      el.animate([{ opacity: 0.55 }, { opacity: 1 }], { duration: 180, easing: "ease" });
      continue;
    }
    el.style.zIndex = dy > 0 ? "1" : "2";
    const anim = el.animate([{ transform: `translateY(${dy}px)` }, { transform: "translateY(0)" }], { duration, easing });
    const reset = () => (el.style.zIndex = "");
    anim.finished.then(reset, reset);
  }
}
