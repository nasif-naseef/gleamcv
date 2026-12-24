// Fits a resume to a page target by tightening the page options, never the
// words: spacing first, then side margins, then text size, one notch at a time
// (the same steps as the editor's fit to page),
// counting pages with the editor's own preview after each. It stops at the
// first fit. If the tightest settings still don't fit, it changes nothing,
// because a squeezed page that is still too long is worse than a roomy one:
// the rest is for cutting words (the resume-pdf skill's next step).
import { readFile } from "node:fs/promises";
import { checkOut } from "./out.js";
import { fitSteps, getMode } from "../dist/model.js";
import { onPaper, pages } from "./render.js";
import { parseResumeText } from "./resume-file.js";
import { writeTheme } from "./theme-file.js";

// What the resume's mode usually allows: students one page, others two.
export const normPages = (resume) => (getMode(resume.mode).id === "student" ? 1 : 2);

// `paper` ("a4" or "letter") fits it to that paper instead of its own; the
// result's theme then includes it, so writing it keeps the two together.
export async function fit(resume, { pages: target = normPages(resume), count = pages, paper } = {}) {
  const own = resume.theme?.paper;
  resume = onPaper(resume, paper);
  const moved = paper !== undefined && paper !== own ? { paper } : {};
  const before = (await count(resume)).pages;
  const base = { target, before, pages: before, fits: before <= target, steps: [], theme: moved };
  if (base.fits) return base;

  // The editor's own steps (app/src/looks/steps.js): the same order, and never a text size that would
  // print a template's body under 9.5pt.
  const steps = [];
  let current = before;
  let previous = {};
  for (const change of fitSteps(resume)) {
    const [option, to] = Object.entries(change).find(([k, v]) => previous[k] !== v);
    previous = change;
    current = (await count({ ...resume, theme: { ...resume.theme, ...change } })).pages;
    steps.push({ option, to, pages: current });
    if (current <= target) return { ...base, pages: current, fits: true, steps, theme: { ...moved, ...change } };
  }
  // Doesn't fit even at the floor: report how far it got, change nothing.
  return { ...base, pages: current, fits: false, steps, theme: {} };
}

// Fits a resume file; with `out`, writes the new page options into the file's
// own JSON (everything else in it stays as written). Nothing is written unless it fits.
export async function fitFile(path, { pages: target, out, paper, beforeWrite, count } = {}) {
  if (out) checkOut(out, ".json", "The resume file");
  const text = await readFile(path, "utf8");
  const { resume, format } = parseResumeText(text);
  const result = await fit(resume, { pages: target, paper, ...(count ? { count } : {}) });
  if (out && result.fits && Object.keys(result.theme).length) {
    const version = await writeTheme(out, { text, format, resume }, result.theme, { beforeWrite });
    return { ...result, out, ...(version ? { version } : {}) };
  }
  return result;
}
