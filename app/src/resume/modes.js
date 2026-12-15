// Audience modes. Switching mode never touches the user's content: it only
// changes the order of sections and the editor's guidance. The printed look and
// layout belong to templates (templates.js); each mode recommends a few.

export const MODES = {
  student: {
    id: "student",
    label: "Student",
    summary: "Education and projects first, for a first job or internship.",
    // Editor tab order after Profile, and the order sections print in.
    order: ["education", "projects", "skills", "experience", "achievements", "certificates"],
    hints: {
      education: "Lead with this. Add your course, expected graduation and grades if they help.",
      projects: "Coursework, hackathons and side projects all count. Link to them.",
      experience: "Part-time jobs, internships, volunteering and societies.",
      achievements: "Scholarships, prizes, competitions, leadership roles.",
      volunteering: "Societies, clubs and causes count: say what you ran or changed.",
    },
  },
  professional: {
    id: "professional",
    label: "Professional",
    summary: "Experience first in a single column that applicant-tracking systems read cleanly.",
    order: ["experience", "skills", "education", "certificates", "achievements", "projects"],
    hints: {
      experience: "Most recent first. Start each line with what changed because of you.",
      skills: "The ones the job ad asks for, in its own words.",
      certificates: "Current certifications and licences that matter for the role.",
    },
  },
  developer: {
    id: "developer",
    label: "Developer",
    summary: "Projects and skills up front in two columns, with your GitHub prominent.",
    order: ["projects", "skills", "experience", "education", "certificates", "achievements"],
    hints: {
      projects: "Your best work first. Link the repo or the live site, and name the stack.",
      skills: "Languages, frameworks and tools you'd be happy to be quizzed on.",
      experience: "Roles, with the scale you worked at: users, requests, team size.",
    },
  },
};

export const MODE_IDS = Object.keys(MODES);
export const DEFAULT_MODE = "professional";

export const getMode = (id) => MODES[id] ?? MODES[DEFAULT_MODE];
