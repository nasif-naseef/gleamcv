import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { MAX_C, MIN_C, tintFor, toOklch } from "./tint";

// Reads tokens.css and works out the real colours for a hue and chroma, in
// light and in dark, so the contrast rules in its header are checked, not hoped.
const css = readFileSync(resolve(__dirname, "tokens.css"), "utf8");

const splitArgs = (text) => {
  const parts = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "(") depth++;
    else if (text[i] === ")") depth--;
    else if (text[i] === "," && depth === 0) {
      parts.push(text.slice(from, i).trim());
      from = i + 1;
    }
  }
  parts.push(text.slice(from).trim());
  return parts;
};

const token = (name) => {
  const match = css.match(new RegExp(`--${name}:\\s*(light-dark\\()?([^;]+?)\\)?;`, "s"));
  if (!match) throw new Error(`no token --${name}`);
  const body = match[2];
  return match[1] ? splitArgs(body) : [body, body];
};

const fromOklab = (L, a, b) => {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
};

// Linear sRGB with alpha for one colour expression, given --h and --c.
function colour(expr, h, c) {
  const text = expr
    .replace(/calc\(var\(--c\) \* ([\d.]+)\)/g, (_, k) => String(c * k))
    .replace(/var\(--h\)/g, String(h))
    .replace(/var\(--c\)/g, String(c));
  let m = text.match(/^oklch\(([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)$/);
  if (m) {
    const [L, C, hue] = [Number(m[1]), Number(m[2]), (Number(m[3]) * Math.PI) / 180];
    return { rgb: fromOklab(L, C * Math.cos(hue), C * Math.sin(hue)), a: m[4] === undefined ? 1 : Number(m[4]) };
  }
  m = text.match(/^rgb\((\d+) (\d+) (\d+)(?: \/ ([\d.]+))?\)$/);
  if (m) return { rgb: [m[1], m[2], m[3]].map((v) => ((Number(v) / 255 + 0.055) / 1.055) ** 2.4), a: m[4] === undefined ? 1 : Number(m[4]) };
  if (text === "#fff") return { rgb: [1, 1, 1], a: 1 };
  throw new Error(`cannot read ${text}`);
}

const over = (top, below) => ({ rgb: top.rgb.map((v, i) => v * top.a + below.rgb[i] * (1 - top.a)), a: 1 });
const luminance = ({ rgb }) => {
  const [r, g, b] = rgb.map((v) => Math.min(1, Math.max(0, v)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

// The hues the resume palettes produce, at the lowest and highest chroma.
const HUES = [12, 42, 95, 165, 232, 290, 340];
const CHROMAS = [MIN_C, 0.06, MAX_C];

describe.each([
  ["light", 0],
  ["dark", 1],
])("%s", (_, side) => {
  // The brightest thing that can sit behind the glass: the lit part of the room.
  const brightest = (h, c) => (side === 0 ? colour("#fff", h, c) : colour("oklch(0.62 calc(var(--c) * 0.7) var(--h))", h, c));

  it.each(HUES.flatMap((h) => CHROMAS.map((c) => [h, c])))("text and control edges read at hue %i chroma %f", (h, c) => {
    const pick = (name) => colour(token(name)[side], h, c);
    const back = brightest(h, c);
    const panel = over(pick("glass"), back);
    const field = over(pick("field"), panel);
    expect(ratio(pick("ink"), panel), "ink on glass").toBeGreaterThanOrEqual(4.5);
    expect(ratio(pick("ink2"), panel), "ink2 on glass").toBeGreaterThanOrEqual(4.5);
    expect(ratio(pick("ink"), field), "ink in a field").toBeGreaterThanOrEqual(4.5);
    expect(ratio(pick("ink2"), field), "ink2 in a field").toBeGreaterThanOrEqual(4.5);
    expect(ratio(pick("acc-ink"), panel), "accent text on glass").toBeGreaterThanOrEqual(4.5);
    expect(ratio(pick("acc-on"), pick("acc")), "text on the accent button").toBeGreaterThanOrEqual(4.5);
    expect(ratio(pick("danger"), panel), "error text on glass").toBeGreaterThanOrEqual(4.5);
    expect(ratio(pick("edge"), panel), "control edge on glass").toBeGreaterThanOrEqual(3);
    expect(ratio(pick("edge"), field), "control edge on a field").toBeGreaterThanOrEqual(3);
  });
});

describe("tintFor", () => {
  it("reads a hue from the resume colour and keeps colour in range", () => {
    const harbour = tintFor("#34678c");
    expect(harbour.h).toBeGreaterThan(225);
    expect(harbour.h).toBeLessThan(260);
    expect(harbour.c).toBeGreaterThan(0.08);
    expect(harbour.c).toBeLessThanOrEqual(MAX_C);
  });
  it("keeps near-greys calm", () => {
    expect(tintFor("#1f1d1a").c).toBeLessThan(0.03);
    expect(tintFor("#777777").c).toBe(MIN_C);
  });
  it("never goes past the cap and ignores colours it cannot read", () => {
    expect(tintFor("#ff0000").c).toBe(MAX_C);
    expect(tintFor("rebeccapurple")).toEqual({ h: 232, c: 0.115 });
  });
  it("converts a known colour to OKLCH", () => {
    const [L, C] = toOklch([255, 255, 255]);
    expect(L).toBeCloseTo(1, 2);
    expect(C).toBeLessThan(0.001);
  });
});
