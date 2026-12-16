// Names shared by the readers: what each part is called, and a blank set of contact fields.
export const TITLES = {
  contact: "Name and contact",
  summary: "Summary",
  experience: "Experience",
  education: "Education",
  skills: "Skills",
  projects: "Projects",
  certificates: "Certificates",
  languages: "Languages",
  volunteering: "Volunteering",
  interests: "Interests",
  achievements: "Achievements",
  references: "References",
};
export const INFO_KEYS = ["name", "subtitle", "userdesc", "email", "contact", "address", "github", "linkedin", "portfolio"];
export const blankInfo = () => Object.fromEntries(INFO_KEYS.map((k) => [k, ""]));

