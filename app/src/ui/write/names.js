import { isCustom } from "../../resume/model";

// The names of sections in the editor (the page's own headings come from resume/i18n.js).
export const SECTION_NAMES = {
  experience: "Experience",
  skills: "Skills",
  education: "Education",
  projects: "Projects",
  certificates: "Certificates",
  achievements: "Achievements",
  languages: "Languages",
  volunteering: "Volunteering",
  interests: "Interests",
  references: "References",
};

export const OPTIONAL_ADDS = [
  { id: "languages", label: "Languages" },
  { id: "volunteering", label: "Volunteering" },
  { id: "interests", label: "Interests" },
  { id: "references", label: "References" },
];

export const sectionName = (resume, id) => (isCustom(id) ? resume.custom.find((c) => c.id === id)?.title.trim() || "Your own section" : SECTION_NAMES[id] ?? id);
