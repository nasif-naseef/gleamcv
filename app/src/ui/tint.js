// The room, the glass and the buttons take their colour from the resume's main
// colour. This turns that colour (a hex or rgb() string, see parseColor) into the
// two numbers tokens.css derives everything from: --h (hue, 0 to 360) and
// --c (how much colour, 0 to MAX_C). Pure functions, no DOM except applyTint.
import { parseColor } from "../resume/contrast";

export const DEFAULT_TINT = { h: 232, c: 0.115 };
export const MAX_C = 0.125;
export const MIN_C = 0.012;
const CHROMA_GAIN = 1.4;

const linear = (v) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

// sRGB (0 to 255 per channel) to OKLCH [L, C, h].
export function toOklch([r, g, b]) {
  const R = linear(r);
  const G = linear(g);
  const B = linear(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const C = Math.hypot(a, bb);
  const h = C < 1e-4 ? 0 : ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360;
  return [L, C, h];
}

// The tint for a resume colour. A colour that cannot be read (a CSS name) keeps the default.
// Chroma is scaled so a medium colour reads as the prototype's (0.115) and
// a near-grey stays calm instead of turning the room blue.
export function tintFor(color) {
  const rgb = parseColor(color);
  if (!rgb) return { ...DEFAULT_TINT };
  const [, C, h] = toOklch(rgb);
  const c = Math.min(MAX_C, Math.max(MIN_C, C * CHROMA_GAIN));
  return { h: Math.round(h * 10) / 10, c: Math.round(c * 1000) / 1000 };
}

// Sets --h and --c on <html>. Returns true when they changed.
export function applyTint(tint, root = document.documentElement) {
  const h = String(tint.h);
  const c = String(tint.c);
  if (root.style.getPropertyValue("--h") === h && root.style.getPropertyValue("--c") === c) return false;
  root.style.setProperty("--h", h);
  root.style.setProperty("--c", c);
  return true;
}
