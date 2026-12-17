// A critically damped spring that can be re-aimed in flight and keeps its
// speed, so a second tap never waits for the first to finish. `get(x, v)` is
// called on every step with the value and its speed. With reduced motion (or
// no animation frames) it jumps straight to the target.
const calm = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;

export function spring(get, { response = 0.38, damping = 1 } = {}) {
  let x = null;
  let v = 0;
  let to = 0;
  let raf = 0;
  let last = 0;
  const step = (t) => {
    const w = (2 * Math.PI) / response;
    const dt = Math.min((t - last) / 1000, 0.032);
    last = t;
    for (let i = 0; i < 4; i++) {
      const h = dt / 4;
      v += (-w * w * (x - to) - 2 * damping * w * v) * h;
      x += v * h;
    }
    if (Math.abs(x - to) < 0.05 && Math.abs(v) < 0.5) {
      x = to;
      v = 0;
      raf = 0;
      get(x, 0);
      return;
    }
    get(x, v);
    raf = requestAnimationFrame(step);
  };
  return {
    to(n, velocity) {
      to = n;
      if (velocity != null) v = velocity;
      if (x == null || calm() || typeof requestAnimationFrame === "undefined") {
        x = n;
        v = 0;
        get(x, 0);
        return;
      }
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(step);
      }
    },
    set(n) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      x = n;
      to = n;
      v = 0;
      get(n, 0);
    },
    stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    },
    get value() {
      return x;
    },
  };
}
