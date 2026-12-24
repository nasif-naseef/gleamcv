// Fits a resume to a page target by tightening the page options, never the
// words: spacing first, then side margins, then text size, one notch at a time
// (the same steps as the editor's fit to page),
// counting pages with the editor's own preview after each. It stops at the
// first fit. If the tightest settings still don't fit, it changes nothing,
// because a squeezed page that is still too long is worse than a roomy one:
// the rest is for cutting words (the resume-pdf skill's next step).
import { readFile, writeFile } from "node:fs/promises";
import { checkOut } from "./out.js";
import { BACKUP_FORMAT, LEGACY_BACKUP_FORMATS, STYLE_KEYS, fitSteps, getMode } from "../dist/model.js";
import { onPaper, pages } from "./render.js";
import { ResumeFileError, parseResumeText } from "./resume-file.js";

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
    if (format === "jsonresume") throw new ResumeFileError("Can't write page options into a JSON Resume file: it has no place for them. Import it into GleamCV first.");
    const data = JSON.parse(text);
    const holder = data.format === BACKUP_FORMAT || LEGACY_BACKUP_FORMATS.includes(data.format) ? data.resume : data;
    const own = holder.theme ?? {};
    // The file is read through the template's look: one that names a template and no style of its
    // own wears that template's, and one whose style was made for another template takes this one's
    // on reading. Written as a bare page option, either would read back in another look (the default
    // colours and font, or the template's own spacing), so the look it was measured in goes with it.
    const settled = own.styledFor === resume.theme.styledFor && STYLE_KEYS.some((k) => k in own);
    const look = settled ? {} : Object.fromEntries([...STYLE_KEYS, "styledFor", "styles"].filter((k) => resume.theme[k] !== undefined).map((k) => [k, resume.theme[k]]));
    holder.theme = { ...own, ...look, ...result.theme };
    const version = beforeWrite ? await beforeWrite() : null;
    await writeFile(out, JSON.stringify(data, null, 2) + "\n");
    return { ...result, out, ...(version ? { version } : {}) };
  }
  return result;
}
