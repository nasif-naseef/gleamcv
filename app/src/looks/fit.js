// Fit to the page: a resume a few lines over a whole page gets the smallest change that wins them
// back. Spacing goes first, then the margins, then the text size, and the text never goes under
// 9.5pt (a template whose small size would is left alone).
import { fitSteps } from "./steps";

export { fitSteps };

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
