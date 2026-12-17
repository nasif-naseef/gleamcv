import { ENTRY_SECTIONS, TAG_SECTIONS, LETTER_FIELDS, availableSections, isCustom } from "./model";

// What one printed document shows, and nothing else of the resume. A PDF that
// carries its resume file inside it, and a share link, hold a copy of the
// resume: that copy must not hold what the document leaves out (a hidden
// section, an optional section never switched on, the cover letter inside a
// resume, the resume inside a letter, a photo set to hidden). The resume it is
// given is not changed. `doc` is "resume" (also what a share link shows) or "letter".
export function shownResume(resume, doc = "resume") {
  const out = structuredClone(resume);
  const none = (keep) => {
    for (const id of ENTRY_SECTIONS) if (!keep.has(id)) out[id] = [];
    for (const id of TAG_SECTIONS) if (!keep.has(id)) out[id] = [];
    out.custom = (out.custom ?? []).filter((c) => keep.has(c.id));
  };
  out.info ??= {};
  if (doc === "letter") {
    // The letter page shows the name, the role line and the contacts, no summary and no photo.
    none(new Set());
    out.info.photourl = "";
    out.info.userdesc = "";
  } else {
    const hidden = new Set(out.sections?.hidden ?? []);
    none(new Set(availableSections(out).filter((id) => !hidden.has(id))));
    if (out.letter) for (const k of LETTER_FIELDS) out.letter[k] = "";
    if (out.theme?.photo === "hidden") out.info.photourl = "";
  }
  // Ids of sections that are gone leave the lists too.
  const sections = out.sections;
  if (sections) {
    const known = new Set([...ENTRY_SECTIONS, ...TAG_SECTIONS, ...(out.custom ?? []).map((c) => c.id)]);
    for (const k of ["order", "hidden", "added", "newPage"]) if (Array.isArray(sections[k])) sections[k] = sections[k].filter((id) => !isCustom(id) || known.has(id));
  }
  return out;
}
