// The changes fit to page tries, mildest first, for the editor (fit.js) and the engine's fit
// (engine/lib/fit.js, the command line and the AI tools), so both take the same steps. Pure: no
// browser, so the engine can bundle it.
import { FIT_ORDER, PAGE_SETTINGS } from "../resume/settings";
import { getTemplate } from "../resume/templates";
import { TEXT_MIN_PT, bodyPoints } from "./record";

// Spacing goes first, then the margins, then the text size, and the text never goes under 9.5pt (a
// template whose small size would, and every older template, keeps its size). Each change includes
// the one before it.
export function fitSteps(resume) {
  const look = getTemplate(resume).look;
  const steps = [];
  let change = {};
  for (const key of FIT_ORDER) {
    const order = PAGE_SETTINGS[key].tighten;
    const at = order.indexOf(resume.theme?.[key]);
    const from = at < 0 ? order.indexOf(PAGE_SETTINGS[key].values[0]) : at;
    for (const value of order.slice(from + 1)) {
      if (key === "size" && !(look && bodyPoints(look, value) >= TEXT_MIN_PT)) break;
      change = { ...change, [key]: value };
      steps.push(change);
    }
  }
  return steps;
}
