import { WIDE_QUERY } from "./layout";

// Bent-light edges for the small bars: near the rim, what is behind the glass
// is pushed sideways as if the glass were thick. It is an SVG displacement
// filter with a map drawn for each bar's size, used as the bar's backdrop
// filter (--lens in glass.css). Chromium draws it; other browsers keep the
// plain blur. Never used on the editing panel, never on a phone, never when
// the device asks for less transparency or more contrast, and dropped when
// the room has had to slow down (data-cheap on <html>).
let count = 0;

const wanted = (win) =>
  /Chrome\//.test(win.navigator.userAgent) &&
  win.matchMedia?.(WIDE_QUERY).matches !== false &&
  !win.matchMedia?.("(prefers-reduced-transparency: reduce), (prefers-contrast: more), (forced-colors: active)").matches;

export function applyLens(el, { rim = 18, depth = 36, blur = 12, win = window } = {}) {
  const query = win.matchMedia?.(WIDE_QUERY);
  let host = null;
  let observer = null;

  const draw = () => {
    const w = Math.round(el.offsetWidth);
    const h = Math.round(el.offsetHeight);
    if (!w || !h) return;
    const canvas = win.document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const g = canvas.getContext?.("2d");
    if (!g) return;
    const r = Math.min(parseFloat(win.getComputedStyle(el).borderTopLeftRadius) || 0, h / 2, w / 2);
    const image = g.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const cx = Math.max(r, Math.min(w - r, x + 0.5));
        const cy = Math.max(r, Math.min(h - r, y + 0.5));
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        const d = Math.hypot(dx, dy);
        let edge;
        let nx = 0;
        let ny = 0;
        if (d > 0.01) {
          edge = r - d;
          nx = dx / d;
          ny = dy / d;
        } else {
          const gaps = [x, w - x, y, h - y];
          const least = Math.min(...gaps);
          const side = gaps.indexOf(least);
          edge = least;
          nx = side === 0 ? -1 : side === 1 ? 1 : 0;
          ny = side === 2 ? -1 : side === 3 ? 1 : 0;
        }
        const t = Math.max(0, 1 - Math.max(0, edge) / rim);
        const k = t * t * t;
        const i = (y * w + x) * 4;
        image.data[i] = 128 - nx * k * 127;
        image.data[i + 1] = 128 - ny * k * 127;
        image.data[i + 2] = 128;
        image.data[i + 3] = 255;
      }
    }
    g.putImageData(image, 0, 0);
    const id = `lens${++count}`;
    host ??= win.document.body.appendChild(win.document.createElement("div"));
    host.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
    host.setAttribute("aria-hidden", "true");
    host.innerHTML = `<svg width="0" height="0"><filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceGraphic" stdDeviation="${blur}" result="b"/><feImage href="${canvas.toDataURL()}" x="0" y="0" width="${w}" height="${h}" result="m"/><feDisplacementMap in="b" in2="m" scale="${depth}" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`;
    el.style.setProperty("--lens", `url(#${id})`);
  };

  const stop = () => {
    observer?.disconnect();
    observer = null;
    host?.remove();
    host = null;
    el.style.removeProperty("--lens");
  };
  const start = () => {
    if (observer || !wanted(win) || typeof win.ResizeObserver === "undefined") return;
    observer = new win.ResizeObserver(draw);
    observer.observe(el);
    draw();
  };
  const onChange = () => (wanted(win) ? start() : stop());
  query?.addEventListener?.("change", onChange);
  start();
  return () => {
    query?.removeEventListener?.("change", onChange);
    stop();
  };
}
