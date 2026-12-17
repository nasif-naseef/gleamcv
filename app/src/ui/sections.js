import { isCustom } from "../resume/model";

// The section bar has five places. Every resume section belongs to one of them.
// "more" holds everything else: projects, certificates, achievements, interests,
// languages, volunteering, references and the person's own sections.
const OWN = { info: "about", experience: "experience", skills: "skills", education: "education" };

// Students and people going into tech write Projects in a place of its own.
export const hasProjectsPlace = (mode) => mode === "student" || mode === "developer";
export const groupOf = (sectionId, mode) => (sectionId === "projects" && hasProjectsPlace(mode) ? "projects" : OWN[sectionId] ?? "more");

// The resume's section ids that live under one place on the bar.
// Projects join the places on the bar for students and tech; More holds the rest.
export const idsIn = (group, resume) =>
  group === "about"
    ? ["info"]
    : group === "more"
      ? [...(hasProjectsPlace(resume.mode) ? [] : ["projects"]), ...["certificates", "achievements", "interests", "languages", "volunteering", "references"], ...resume.custom.map((c) => c.id)]
      : [group];

export { isCustom };

// What the undo toast says after something is removed.
const REMOVED = {
  experience: "Job removed",
  education: "Education removed",
  projects: "Project removed",
  certificates: "Certificate removed",
  languages: "Language removed",
  volunteering: "Volunteer role removed",
  references: "Reference removed",
  custom: "Section removed",
  all: "Resume cleared",
};
export const removedLabel = (section) => REMOVED[section] ?? "Entry removed";
