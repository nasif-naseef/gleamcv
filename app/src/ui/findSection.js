import { strings } from "../resume/i18n";
import { idsIn } from "./sections";

// Finds the parts of the printed page that belong to one place on the section
// bar. The page's markup has no ids on its sections, so a section is found by
// its heading (in the page's own language, or the person's title for their own
// sections); a data-section="experience" on a section, if the page has one,
// wins. The header and contact line belong to "about".
export function findSections(root, resume, group) {
  if (!root) return [];
  if (group === "about") return [...root.querySelectorAll("header, .r-contacts")].filter((el) => !el.closest(".r-section"));
  return findSectionsByIds(root, resume, idsIn(group, resume));
}

// The same, for particular section ids ("experience", "custom-3").
export function findSectionsByIds(root, resume, ids) {
  if (!root) return [];
  const t = strings(resume.theme.language);
  const wanted = new Map();
  for (const id of ids) {
    const custom = resume.custom.find((c) => c.id === id);
    wanted.set(custom ? custom.title.trim() || t.other : t[id], id);
  }
  return [...root.querySelectorAll(".r-section")].filter((el) => {
    const tagged = el.dataset.section;
    if (tagged) return ids.includes(tagged);
    return wanted.has(el.querySelector(".r-heading")?.textContent.trim());
  });
}

// Which place on the bar a click inside the page belongs to, or null.
export function groupAt(root, resume, target) {
  for (const group of ["about", "experience", "skills", "education", "projects", "more"]) {
    if (findSections(root, resume, group).some((el) => el.contains(target))) return group;
  }
  return null;
}
