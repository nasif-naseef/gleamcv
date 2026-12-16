import { OPTIONAL_SECTIONS, blankEntry, normalizeResume, PAGE_OPTIONS } from "../resume/model.js";

// The resume that confirmed parts make. It always starts again from `base` (the page as it was when the
// import began), so confirming, changing and skipping a part in any order gives the same page.
//
// part ids: contact, summary, experience, education, skills, projects, certificates, languages, volunteering,
// achievements, interests, references, and custom-*. `other` is the lines the person chose to keep.
const clean = (s) => (typeof s === "string" ? s : "");

function entryOf(section, fields) {
  const entry = blankEntry(section);
  for (const key of Object.keys(entry)) entry[key] = clean(fields[key]);
  return entry;
}

export function applyParts(base, parts, { language, other = [] } = {}) {
  const resume = JSON.parse(JSON.stringify(base));
  const added = new Set(resume.sections?.added ?? []);
  for (const part of parts) {
    if (part.id === "contact") {
      // The summary is its own part, so skipping it leaves the summary out.
      for (const [k, v] of Object.entries(part.info)) if (k !== "userdesc") resume.info[k] = clean(v);
    } else if (part.id === "summary") resume.info.userdesc = clean(part.text);
    else if (part.tags) resume[part.id] = part.tags.map(clean).filter(Boolean);
    else if (part.custom) {
      resume.custom = [...(resume.custom ?? []), { id: `custom-${part.id.replace(/^custom-/, "")}`, title: clean(part.title), entries: part.entries.map((e) => entryOf("custom-", e.fields)) }];
    } else if (part.entries) {
      resume[part.id] = part.entries.map((e) => entryOf(part.id, e.fields));
      if (OPTIONAL_SECTIONS.includes(part.id)) added.add(part.id);
    }
  }
  if (OPTIONAL_SECTIONS.includes("interests") && resume.interests?.length) added.add("interests");
  if (other.length) {
    resume.custom = [...(resume.custom ?? []), { id: "custom-other", title: "Other", entries: [{ ...entryOf("custom-", { desc: other.join("\n") }) }] }];
  }
  resume.sections = { ...resume.sections, added: [...added] };
  if (language && language !== "en" && PAGE_OPTIONS.language.includes(language)) resume.theme = { ...resume.theme, language };
  return normalizeResume(resume);
}
