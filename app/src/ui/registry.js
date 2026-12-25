import { lazy } from "react";
import { getMode } from "../resume/modes";
import { hasProjectsPlace } from "./sections";

// Every screen the editor can show. One line each: the title (used for the
// announcement and the placeholder while a screen loads) and the file that
// holds it. A view's file exports one component as its default; it gets
// everything from useApp() (see AppProvider.jsx).
//
// To add a view: create ui/views/<name>.jsx, add a line here, and go("<id>").
export const SECTIONS = [
  { id: "about", title: "About you", question: "First, who are you?" },
  { id: "experience", title: "Experience", question: "Where have you made a difference?" },
  { id: "skills", title: "Skills", question: "What are you good at?" },
  { id: "education", title: "Education", question: "Where did you study?" },
  { id: "more", title: "More", question: "Anything to be proud of?" },
];

// The bar for an audience: About you, then the places in the order that audience's page prints them
// (resume/modes.js), then More. Projects have a place of their own for students and tech only.
const PROJECTS = { id: "projects", title: "Projects", question: "What have you made?" };
export function sectionsFor(mode) {
  const own = getMode(mode).order.filter((id) => id === "experience" || id === "skills" || id === "education" || (id === "projects" && hasProjectsPlace(mode)));
  const by = { ...Object.fromEntries(SECTIONS.map((s) => [s.id, s])), projects: PROJECTS };
  return [SECTIONS[0], ...own.map((id) => by[id]), SECTIONS[SECTIONS.length - 1]];
}

export const VIEWS = {
  start: { title: "What is this resume for?", load: () => import("./views/start.jsx") },
  "write/about": { title: "First, who are you?", load: () => import("./views/write-about.jsx") },
  "write/experience": { title: "Where have you made a difference?", load: () => import("./views/write-experience.jsx") },
  "write/skills": { title: "What are you good at?", load: () => import("./views/write-skills.jsx") },
  "write/education": { title: "Where did you study?", load: () => import("./views/write-education.jsx") },
  "write/more": { title: "Anything to be proud of?", load: () => import("./views/write-more.jsx") },
  "write/projects": { title: "What have you made?", load: () => import("./views/write-projects.jsx") },
  look: { title: "Choose a look", load: () => import("./views/look.jsx") },
  check: { title: "Check before you save", load: () => import("./views/check.jsx") },
  saved: { title: "Saved", load: () => import("./views/saved.jsx") },
  import: { title: "Bring in an old resume", load: () => import("./views/import.jsx") },
  connect: { title: "Connect your AI", load: () => import("./views/connect.jsx") },
  review: { title: "Changes to review", load: () => import("./views/review.jsx") },
  changes: { title: "Your changes", load: () => import("./views/changes.jsx") },
  letter: { title: "Write a cover letter", load: () => import("./views/letter.jsx") },
  jobs: { title: "Jobs you are applying for", load: () => import("./views/jobs.jsx") },
  resumes: { title: "Your resumes", load: () => import("./views/resumes.jsx") },
  share: { title: "Share as a link", load: () => import("./views/share.jsx") },
};

export const VIEW_IDS = Object.keys(VIEWS);
export const DEFAULT_SECTION = "experience";

const lazyViews = {};
// The component for a view id (created once, so React keeps it between renders).
export const viewComponent = (id) => (lazyViews[id] ??= lazy(VIEWS[id].load));

export const isWriteView = (id) => typeof id === "string" && id.startsWith("write/");
export const sectionOf = (id) => (isWriteView(id) ? id.slice(6) : null);
export const sectionIndex = (section, mode) => sectionsFor(mode).findIndex((s) => s.id === section);

// "write" alone means the section being worked on. Unknown names are not views.
export function resolveView(id, section = DEFAULT_SECTION) {
  if (id === "write") return `write/${section}`;
  return Object.hasOwn(VIEWS, id) ? id : null;
}
