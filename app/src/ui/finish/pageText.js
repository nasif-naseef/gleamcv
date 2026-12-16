import { bulletLines } from "../../resume/bullets";
import { stripInline } from "../../resume/inlineText";
import { visibleSections } from "../../resume/model";
import { present } from "../../resume/entries";
import { getMode } from "../../resume/modes";

const flat = (s) => String(s).replace(/\s+/g, "").toLowerCase();

// The words that should be on the page, from what the person wrote and what is shown.
function expected(resume) {
  const out = [resume.info.name, resume.info.subtitle, resume.info.email];
  const shown = visibleSections(resume, getMode(resume.mode));
  for (const id of shown) {
    if (id === "experience") {
      for (const e of present(resume.experience)) out.push(e.postname, e.company, ...bulletLines(e.expdesc).map(stripInline));
    } else if (id === "education") {
      for (const e of present(resume.education)) out.push(e.school, e.course);
    } else if (id === "skills") out.push(...resume.skills);
  }
  return out.map((x) => String(x ?? "").trim()).filter((x) => x.length > 1);
}

// Checks the printed page itself, as drawn: is every word the person wrote there as text (not
// a picture, not cut off)? `root` is the page's element. Returns { ok, missing }.
export function pageTextCheck(root, resume) {
  if (!root) return { ok: null, missing: [] };
  const text = flat(root.textContent ?? "");
  const missing = expected(resume).filter((s) => !text.includes(flat(s)));
  return { ok: missing.length === 0, missing: missing.slice(0, 5) };
}
