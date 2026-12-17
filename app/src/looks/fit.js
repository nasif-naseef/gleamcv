// Fit to the page: a resume a few lines over a whole page gets the smallest change that wins them
// back. Spacing goes first, then the margins, then the text size, and the text never goes under
// 9.5pt (a template whose small size would is left alone).
import { PAGE_OPTIONS } from "../resume/model";
import { getTemplate } from "../resume/templates";
import { TEXT_MIN_PT, bodyPoints } from "./record";

// Each option from the roomiest setting to the tightest.
const LADDER = [
  ["spacing", ["relaxed", "normal", "compact"]],
  ["margins", ["wide", "normal", "narrow"]],
  ["size", ["large", "medium", "small"]],
];

// The changes to try, mildest first. Each includes the one before it.
export function fitSteps(resume) {
  const look = getTemplate(resume).look;
  const steps = [];
  let change = {};
  for (const [key, order] of LADDER) {
    const at = order.indexOf(resume.theme[key]);
    const from = at < 0 ? order.indexOf(PAGE_OPTIONS[key][0]) : at;
    for (const value of order.slice(from + 1)) {
      if (key === "size" && !(look && bodyPoints(look, value) >= TEXT_MIN_PT)) break;
      change = { ...change, [key]: value };
      steps.push(change);
    }
  }
  return steps;
}

const withChange = (resume, change) => ({ ...resume, theme: { ...resume.theme, ...change } });

// The theme change ({spacing, margins, size}, only what changes) that takes the resume down at
// least one page, or null: it is on one page already, or nothing allowed is enough.
// `measure(resume)` gives the page count as the preview counts it; the default draws the resume
// off screen, so it needs a browser.
export async function fitToPage(resume, measure) {
  measure ??= (await import("./measure.jsx")).measurePages;
  const pages = await measure(resume);
  if (pages <= 1) return null;
  for (const change of fitSteps(resume)) {
    if ((await measure(withChange(resume, change))) < pages) return change;
  }
  return null;
}

export const applyFit = withChange;
