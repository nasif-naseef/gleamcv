// WCAG contrast of the theme colours against the white page. The built-in
// palettes pass; colours a person picks (or a file carries) are free-form, so
// they're checked here. Pure functions, no DOM.

// Hex (#rgb, #rrggbb) and rgb()/rgba() are read; other CSS colours (names,
// hsl) return null, and nothing is judged for them.
export function parseColor(value) {
  const s = String(value ?? "").trim().toLowerCase();
  let m = s.match(/^#([0-9a-f]{3})$/);
  if (m) return [...m[1]].map((c) => parseInt(c + c, 16));
  m = s.match(/^#([0-9a-f]{6})$/);
  if (m) return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
  m = s.match(/^rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})(?:[\s,/]+[\d.]+%?)?\s*\)$/);
  if (m) return [m[1], m[2], m[3]].map((n) => Math.min(255, Number(n)));
  return null;
}

const channel = (v) => {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
export const luminance = ([r, g, b]) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);

const WHITE = [255, 255, 255];

// Contrast ratio of a colour on the white page (1 to 21), or null if unreadable.
export function contrastOnWhite(value) {
  const rgb = parseColor(value);
  if (!rgb) return null;
  return 1.05 / (luminance(rgb) + 0.05);
}

// What each colour does on the page decides what it must reach (WCAG 2.x):
// the primary colours text (the name, the headings): 4.5. The accent colours
// rules, bullets and link underlines: 3.
export const MINIMUM = { primary: 4.5, secondary: 3 };

// A darker version of the colour that reaches `min`, keeping its hue: mixes
// toward black in 4% steps. Returns "#rrggbb"; the colour itself if it already passes.
export function legible(value, min) {
  const rgb = parseColor(value);
  if (!rgb) return null;
  for (let step = 0; step <= 25; step++) {
    const mix = rgb.map((c) => Math.round(c * (1 - step * 0.04)));
    if (1.05 / (luminance(mix) + 0.05) >= min) return `#${mix.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
  }
  return "#000000";
}

// The theme's colours that fall short: [{ which: "primary", ratio, min, fix }].
export function weakColors(theme) {
  return Object.entries(MINIMUM).flatMap(([which, min]) => {
    const ratio = contrastOnWhite(theme[which]);
    return ratio !== null && ratio < min ? [{ which, ratio: Math.round(ratio * 10) / 10, min, fix: legible(theme[which], min) }] : [];
  });
}

// How a colour looks to a reader with protanopia, deuteranopia or tritanopia
// (Machado, Oliveira and Fernandes 2009, full severity), in linear RGB.
const CVD = {
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritanopia: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};
const toSrgb = (c) => {
  const v = Math.min(1, Math.max(0, c));
  return Math.round((v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055) * 255);
};

// The colour as each kind of colour blindness sees it: { protanopia: [r,g,b], ... }.
export function colorBlindViews(value) {
  const rgb = parseColor(value);
  if (!rgb) return null;
  const lin = rgb.map(channel);
  return Object.fromEntries(
    Object.entries(CVD).map(([kind, m]) => [kind, m.map((row) => toSrgb(row[0] * lin[0] + row[1] * lin[1] + row[2] * lin[2]))])
  );
}

// The lowest contrast on the white page that the colour has for any reader,
// with or without colour blindness.
export function worstContrastOnWhite(value) {
  const views = colorBlindViews(value);
  if (!views) return null;
  return Math.min(contrastOnWhite(value), ...Object.values(views).map((rgb) => 1.05 / (luminance(rgb) + 0.05)));
}
