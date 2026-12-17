// The check before saving, for the command line and the MCP servers: the app's own pure check
// (app/src/resume/check.js, so the editor's Check screen says the same), with the page count.
// It judges the resume's data and wording only: whether a printed PDF's text can be read is what
// `ats-check` finds out by printing it. There is never a score.
import { check, checkText } from "../dist/model.js";

// `pages`: the page count when the caller already has it (the hosted server cannot print), else
// `count` is called to get it; when that fails (no browser) the length is simply not judged.
export async function checkResume(resume, { pages, count } = {}) {
  let known = Number.isInteger(pages) && pages > 0 ? pages : null;
  let note;
  if (known === null && count) {
    try {
      known = (await count(resume)).pages;
    } catch (error) {
      note = `The length was not checked: ${String(error.message).split("\n")[0]}`;
    }
  }
  const result = check(resume, known);
  return { pages: known, ...result, ...(note ? { note } : {}), text: checkText(result) };
}
