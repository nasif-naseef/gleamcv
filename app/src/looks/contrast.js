// Contrast for every place a template puts a colour on something that is not plain paper: a tint, a
// band, a solid tab. A template is checked for the parts it uses, with each of its six colour
// pairs, because the person can pick any of them. Pure functions; the numbers are WCAG 2.x.
import { luminance, parseColor } from "../resume/contrast";

// The same colours parts/*.css uses (--r-ink in resumestyling.css, --l-soft in parts/base.css).
const PAPER = "#ffffff";
const INK = "#141414";
const SOFT = "#565b66";

const toHex = (rgb) => `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`;

// CSS color-mix(in srgb, a pct%, b): `pct` percent of a, the rest b.
export const mix = (a, pct, b) => {
  const [x, y] = [parseColor(a), parseColor(b)];
  return toHex(x.map((c, i) => (c * pct) / 100 + (y[i] * (100 - pct)) / 100));
};

export function ratio(fg, bg) {
  const [a, b] = [luminance(parseColor(fg)), luminance(parseColor(bg))];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

// What a colour pair has to do, as [label, text colour, background, minimum ratio].
export function contrastChecks(look, [primary, accent]) {
  const tint = mix(primary, 7, PAPER);
  const tint2 = mix(primary, 14, PAPER);
  const band = mix(primary, 86, "#000000");
  const checks = [
    ["primary on paper", primary, PAPER, 4.5],
    ["accent on paper", accent, PAPER, 3],
    ["grey text on paper", SOFT, PAPER, 4.5],
  ];
  const tinted = look.head === "tint" || look.body === "tint";
  if (tinted) {
    checks.push(["primary on the tint", primary, tint, 4.5], ["grey text on the tint", SOFT, tint, 4.5], ["accent on the tint", accent, tint, 3], ["ink on the tint", INK, tint, 4.5]);
  }
  if (look.head === "band") {
    checks.push(["white on the band", PAPER, band, 4.5], ["pale text on the band", mix(primary, 14, PAPER), band, 4.5]);
  }
  if (look.section === "tab") checks.push(["white on the tab", PAPER, primary, 4.5]);
  if (look.tags === "tinted") checks.push(["ink on the tag tile", INK, tint2, 4.5]);
  if (look.tags === "mono") checks.push(["ink on the tag tile", INK, tint, 4.5]);
  return checks;
}

// Sentences about every check that falls short, for lookProblems.
export function contrastProblems(look) {
  const out = [];
  look.colours?.forEach((pair, i) => {
    for (const [label, fg, bg, min] of contrastChecks(look, pair)) {
      const r = ratio(fg, bg);
      if (r < min) out.push(`colour ${i + 1} (${pair.join(" ")}): ${label} is ${r.toFixed(1)}:1, under ${min}:1`);
    }
  });
  return out;
}

// Every check as a row, for the contrast report: { colour, label, ratio, min, ok }.
export const contrastReport = (look) =>
  look.colours.flatMap((pair, colour) =>
    contrastChecks(look, pair).map(([label, fg, bg, min]) => ({ colour: colour + 1, label, ratio: ratio(fg, bg), min, ok: ratio(fg, bg) >= min }))
  );
