// The faint example: sample text, one set per audience, that the page shows
// for every part the person has not written yet. It is a picture of what a
// finished part looks like, not content.
//
// It never reaches the saved resume, print, a download, a share link, the live
// session or the page count, because it is added only to the copy of the
// resume that Stage draws on screen (`withExample`), and every string in it
// starts with an invisible mark (MARK) so the page can find and grey it out
// (Stage.jsx) and print.css and the page counter can leave it out.
//
// For the look package's small pictures: `exampleResume(mode)` is a whole
// sample resume, and `isExample(resume, part)` says whether a part would still
// show the sample.
import { strings } from "../../resume/i18n";
import { ENTRY_SECTIONS, emptyResume, hasText, isLetterEmpty } from "../../resume/model";
import { getMode } from "../../resume/modes";

// U+2063 INVISIBLE SEPARATOR: zero width, and not whitespace, so trim() keeps it.
export const MARK = "\u2063";
export const isExampleText = (text) => typeof text === "string" && text.includes(MARK);

// The parts of the page that are filled in one by one.
export const PARTS = ["name", "headline", "summary", "contact", "experience", "skills", "education", "projects"];

const lines = (...list) => list.join("\n");

const SAMPLES = {
  professional: {
    info: {
      name: "Maya Okafor",
      subtitle: "Product Manager",
      userdesc: "Product manager with seven years in business payments. I turn messy customer problems into small bets we can ship, and I check what changed.",
      email: "maya.okafor@example.com",
      contact: "+44 20 7946 0000",
      address: "London, UK",
    },
    experience: [
      {
        postname: "Senior Product Manager",
        company: "Ledgerline",
        from: "Apr 2022",
        to: "Present",
        expdesc: lines(
          "Own invoicing for business customers, working with eight engineers and two designers.",
          "Cut failed payments by launching smart retries.",
          "Replaced the yearly roadmap with six-week bets, each reviewed against usage data."
        ),
      },
      {
        postname: "Product Manager",
        company: "Tillpoint",
        from: "Jun 2019",
        to: "Mar 2022",
        expdesc: lines("Launched self-serve onboarding; sign-up to first payment fell from nine days to two.", "Ran customer interviews every quarter and kept them in a shared library."),
      },
    ],
    skills: ["Product discovery", "Roadmapping", "SQL", "Experiment design", "Payments"],
    education: [{ school: "University of Leeds", course: "BSc Economics", from: "2014", to: "2017", ach: "First-class honours" }],
    projects: [],
  },
  student: {
    info: {
      name: "Priya Raman",
      subtitle: "Computer science student",
      userdesc: "Second-year computer science student looking for a summer internship. I like turning a small idea into something people use, and I learn fast.",
      email: "priya.raman@example.com",
      contact: "+44 7700 900123",
      address: "Manchester, UK",
    },
    experience: [
      {
        postname: "Barista and shift lead",
        company: "Corner Roast",
        from: "Sep 2023",
        to: "Present",
        expdesc: lines("Open the shop on weekends and run the till and the rota.", "Trained two new starters, who now work shifts alone."),
      },
    ],
    skills: ["Python", "JavaScript", "Git", "Teamwork", "Public speaking"],
    education: [
      {
        school: "University of Manchester",
        course: "BSc Computer Science",
        from: "2023",
        to: "2026",
        ach: lines("Expected first-class honours.", "Dissertation on route planning for buses."),
      },
    ],
    projects: [
      { name: "Study timetable", link: "github.com/priya-raman/timetable", tech: "React, Node", desc: "A timetable that moves around your deadlines. My course group uses it." },
      { name: "Campus bike map", link: "", tech: "Python, Leaflet", desc: "A map of bike racks and repair stands, built for a hackathon." },
    ],
  },
  developer: {
    info: {
      name: "Daniel Reyes",
      subtitle: "Full-stack developer",
      userdesc: "Developer who likes small, fast tools and clear code. Moved a billing service to a new queue without downtime.",
      email: "daniel.reyes@example.com",
      contact: "",
      address: "Lisbon, Portugal",
      github: "github.com/daniel-reyes",
    },
    experience: [
      {
        postname: "Software Engineer",
        company: "Brightwell",
        from: "Feb 2021",
        to: "Present",
        expdesc: lines("Moved the billing service to a new job queue with no downtime.", "Cut the test suite from twelve minutes to four by running it in parallel."),
      },
    ],
    skills: ["TypeScript", "Go", "PostgreSQL", "Docker", "Testing"],
    education: [{ school: "University of Porto", course: "BSc Informatics", from: "2016", to: "2019", ach: "" }],
    projects: [
      { name: "Queue Replay", link: "github.com/daniel-reyes/queue-replay", tech: "Go, Redis", desc: "A command-line tool that replays failed jobs safely, with a dry run first." },
      { name: "Tiny Status", link: "github.com/daniel-reyes/tiny-status", tech: "TypeScript, SQLite", desc: "A one-file status page for small teams." },
    ],
  },
};

const sampleFor = (mode) => SAMPLES[mode] ?? SAMPLES.professional;

// The sample for an audience, with no mark: plain text for a small picture.
export const exampleFor = (mode) => sampleFor(mode);

// A whole sample resume for an audience, on top of `base` (a resume of the same shape; default empty).
export function exampleResume(mode, base = emptyResume()) {
  const s = sampleFor(mode);
  return { ...base, mode, info: { ...base.info, ...s.info }, experience: s.experience, skills: s.skills, education: s.education, projects: s.projects };
}

const INFO_OF = { name: ["name"], headline: ["subtitle"], summary: ["userdesc"], contact: ["email", "contact", "address", "github"] };
const SECTION_OF = { experience: "experience", skills: "skills", education: "education", projects: "projects" };

// Projects have their own place on the bar for students and for tech, so only those two get a sample.
const showsProjects = (mode) => ["student", "developer"].includes(mode);

// Whether the page would show the sample for this part: it has no text of the person's own,
// and the section is not hidden or left out of this audience.
export function isExample(resume, part) {
  const keys = INFO_OF[part];
  if (keys) return keys.every((k) => !(resume.info[k] ?? "").trim());
  const section = SECTION_OF[part];
  if (!section) return false;
  if ((resume.sections?.hidden ?? []).includes(section)) return false;
  if (section === "projects" && !showsProjects(resume.mode)) return false;
  const list = resume[section] ?? [];
  return section === "skills" ? list.length === 0 : !list.some((entry) => hasText({ ...entry, roles: undefined }) || (entry.roles ?? []).some(hasText));
}

// Whether the page is the person's own: there is a name and at least one real entry. From then on no
// sample shows anywhere, so nobody mistakes grey sample text beside their own words for their own.
export function isEstablished(resume) {
  if (!(resume.info?.name ?? "").trim()) return false;
  return ENTRY_SECTIONS.some((section) => (resume[section] ?? []).some((entry) => hasText({ ...entry, roles: undefined }) || (entry.roles ?? []).some(hasText)));
}

export const exampleParts = (resume) => (isEstablished(resume) ? [] : PARTS.filter((part) => isExample(resume, part)));

const mark = (text) => (text ? MARK + text.replaceAll("\n", `\n${MARK}`) : text);
const markEntry = (entry) => Object.fromEntries(Object.entries(entry).map(([k, v]) => [k, typeof v === "string" ? mark(v) : v]));

// The copy of the resume to draw on screen: the person's own parts as they are, the others as the sample, marked.
// Never save, print or send this copy.
export function withExample(resume) {
  const parts = exampleParts(resume);
  if (!parts.length) return resume;
  const s = sampleFor(resume.mode);
  const info = { ...resume.info };
  for (const part of parts) for (const k of INFO_OF[part] ?? []) if (s.info[k]) info[k] = mark(s.info[k]);
  const next = { ...resume, info };
  for (const part of parts) {
    const section = SECTION_OF[part];
    if (!section) continue;
    next[section] = section === "skills" ? s.skills.map(mark) : s[section].map(markEntry);
  }
  return next;
}

// The letter's sample, one per audience. Shown only while the whole letter is empty.
const LETTERS = {
  professional: [
    "I am applying for the Senior Product Manager role. For three years I have run invoicing for business customers at Ledgerline, and I would like to do that work for a larger market.",
    "Last year I cut failed payments by launching smart retries. I spent the first month with the support team, reading what customers wrote, and that is where the idea came from.",
    "I would be glad to talk through how your team decides what to build next.",
  ],
  student: [
    "I am applying for the summer internship. I am in my second year of Computer Science, and your team makes a tool I use every week.",
    "Last term I built a timetable app that my course now shares. I learned most from the people who found it confusing, and I rewrote the first screen twice because of them.",
    "I am free from June and would be glad to talk.",
  ],
  developer: [
    "I am applying for the Software Engineer role. I like work where a slow or fragile system becomes one nobody has to think about.",
    "At Brightwell I moved the billing service to a new job queue with no downtime. I wrote the plan, ran both queues side by side for two weeks, and switched on a quiet Tuesday.",
    "I would be glad to walk you through how I did it and what I would change.",
  ],
};
export function withLetterExample(resume) {
  if (!isLetterEmpty(resume)) return resume;
  const t = strings(resume.theme.language);
  const body = (LETTERS[resume.mode] ?? LETTERS.professional).map(mark).join("\n\n");
  return { ...resume, letter: { ...resume.letter, greeting: mark(t.greeting), body, closing: mark(t.closing) } };
}
