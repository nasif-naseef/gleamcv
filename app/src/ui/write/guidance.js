// What each writing screen says: a question, one line of help, and for the hard
// parts two example answers to look at (never inserted for you). Written for
// someone who thinks they have nothing to write. One set per audience; the
// audience is the resume's mode (student, professional, developer).
//
// Wording kept from the earlier hints in resume/modes.js where it was good:
// "Lead with this. Add your course, expected graduation and grades if they
// help.", "Coursework, hackathons and side projects all count. Link to them.",
// "Your best work first. Link the repo or the live site, and name the stack.",
// "Languages, frameworks and tools you'd be happy to be quizzed on.", "The ones
// the job ad asks for, in its own words.", "Societies, clubs and causes count:
// say what you ran or changed."

// key: the screen (about, experience, skills, education, projects, more) or a
// part of one (summary, points, projectText, and a section's own id in More).
const GUIDE = {
  about: {
    professional: { question: "First, who are you?", help: "Your name, what you do and how to reach you. A person reading it should know who you are in five seconds." },
    student: { question: "First, who are you?", help: "Your name, what you study and how to reach you. Short is fine." },
    developer: { question: "First, who are you?", help: "Your name, what you build and where to find your work." },
  },
  summary: {
    professional: {
      help: "Two or three sentences: who you are, what you do, what you want next.",
      examples: [
        "Product manager with seven years in business payments. I turn messy customer problems into small bets we can ship, and I check what changed.",
        "Nurse of ten years, the last four on a surgical ward. I stay calm under pressure and I am good at explaining things to worried families.",
      ],
    },
    student: {
      help: "Say what you study and what you are looking for. You do not need work history to write this.",
      examples: [
        "Second-year biology student looking for a summer lab placement. I like careful, repeatable work, and I ran my team's data checks on my last project.",
        "Final-year student who has worked weekends in a cafe for two years. I am reliable, quick to learn and ready for a first office job.",
      ],
    },
    developer: {
      help: "Two or three sentences: what you build, what you like working on, what you want next.",
      examples: [
        "Developer who likes small, fast tools and clear code. I build web apps in TypeScript and Go, and I write the tests first.",
        "Self-taught developer with a habit tracker that my friends use every day. Looking for a first role where I can learn from a team.",
      ],
    },
  },
  experience: {
    professional: { question: "Where have you made a difference?", help: "Most recent first. Start each line with what changed because of you." },
    student: { question: "What have you done so far?", help: "Part-time jobs, internships, volunteering and societies all count. Add the ones where you were trusted with something." },
    developer: { question: "Where have you shipped something?", help: "Roles, with the scale you worked at: users, requests, team size." },
  },
  points: {
    professional: {
      label: "What changed because of you?",
      help: "One line per point: what you did, then the result. Nothing comes to mind? Think of a time someone thanked you, or something got easier.",
      placeholder: "Cut failed payments with smart retries.\nLaunched self-serve sign-up.",
      examples: ["Cut failed payments by launching smart retries.", "Trained six new starters, and all of them passed their first review."],
    },
    student: {
      label: "What did you do there?",
      help: "One line per point: what you did, then what came of it. Being trusted with keys, money or new people is worth a line.",
      placeholder: "Opened the shop alone on weekends.\nTrained two new starters.",
      examples: ["Opened the shop alone on weekends and kept the till right every week.", "Helped run the society's fresher fair, and our sign-ups went up."],
    },
    developer: {
      label: "What did you ship?",
      help: "One line per point: what you built or fixed, then what it changed for people or for the team.",
      placeholder: "Moved billing to a new queue with no downtime.\nCut the test run from twelve minutes to four.",
      examples: ["Moved the billing service to a new queue with no downtime.", "Cut the test run from twelve minutes to four by running it in parallel."],
    },
  },
  skills: {
    professional: { question: "What are you good at?", help: "The ones the job ad asks for, in its own words. Add one at a time.", placeholder: "Roadmapping" },
    student: { question: "What can you already do?", help: "Software, languages, teamwork, speaking. Things you can show are worth more than a long list.", placeholder: "Python" },
    developer: { question: "What do you work with?", help: "Languages, frameworks and tools you'd be happy to be quizzed on.", placeholder: "PostgreSQL" },
  },
  education: {
    professional: { question: "Where did you study?", help: "Degrees, courses and schools. Short is fine." },
    student: { question: "What are you studying?", help: "Lead with this. Add your course, expected graduation and grades if they help." },
    developer: { question: "How did you learn?", help: "Degrees, bootcamps and courses. Add what you are learning now." },
  },
  highlights: {
    professional: { label: "Highlights", help: "One line each. Honours, a thesis, a prize.", placeholder: "First-class honours" },
    student: {
      label: "Highlights",
      help: "One line each: grades, a project, a prize or a module you loved.",
      placeholder: "Expected first-class honours",
      examples: ["Dissertation on route planning for buses.", "Won the department prize for first-year coding."],
    },
    developer: { label: "Highlights", help: "One line each. A thesis, a prize, a course you finished.", placeholder: "Thesis on database indexes" },
  },
  projects: {
    professional: { question: "What have you made?", help: "Work outside your jobs: a talk, a side project, a report. Add a link so people can see it." },
    student: { question: "What have you made?", help: "Coursework, hackathons and side projects all count. Link to them." },
    developer: { question: "What have you built?", help: "Your best work first. Link the repo or the live site, and name the stack." },
  },
  projectText: {
    professional: { label: "What is it, and why does it matter?", help: "One or two lines.", placeholder: "What it does and who it helped." },
    student: {
      label: "What is it?",
      help: "One or two lines: what it does, who uses it, what you learned.",
      placeholder: "What it does and who uses it.",
      examples: ["A timetable that moves around your deadlines. My course group uses it.", "A map of bike racks and repair stands, built over a weekend hackathon."],
    },
    developer: {
      label: "What does it do?",
      help: "One or two lines: the problem it solves and one thing you are proud of in how it works.",
      placeholder: "The problem it solves.",
      examples: ["A command-line tool that replays failed jobs safely, with a dry run first.", "A one-file status page for small teams."],
    },
  },
  letter: {
    professional: {
      help: "Three or four short paragraphs: why this job, why you, and how to reach you. Leave an empty line between paragraphs.",
      examples: [
        "I'm applying for the Product Manager role at Acme. For seven years I have worked on business payments, and your move into invoicing is the work I enjoy most.",
        "I saw that you are opening a second ward. I have run night shifts on a surgical ward for four years and I would like to help set up the new one.",
      ],
    },
    student: {
      help: "Three or four short paragraphs: why this job, what you can already do, and when you are free. Leave an empty line between paragraphs.",
      examples: [
        "I'm a second-year computer science student, and I would like to apply for your summer internship. I built a timetable app that my course group uses every week.",
        "I have worked weekends in a cafe for two years and I am looking for my first office job. I am used to being on time and to learning quickly.",
      ],
    },
    developer: {
      help: "Three or four short paragraphs: why this team, one thing you built, and how to reach you. Leave an empty line between paragraphs.",
      examples: [
        "I'm applying for the backend role. I like your public status page, and I have built something similar: a one-file status page for small teams.",
        "I moved a billing service to a new queue without downtime, and I would like to do the same kind of careful work on your payments team.",
      ],
    },
  },
  more: {
    professional: { question: "Anything to be proud of?", help: "Awards, certificates, languages, volunteering. Add only what helps this job." },
    student: { question: "Anything to be proud of?", help: "Prizes, societies, volunteering and languages all count here." },
    developer: { question: "Anything to be proud of?", help: "Certificates, talks, open source, languages. Add only what helps this job." },
  },
  achievements: {
    professional: { help: "Awards and things you led. One line each.", placeholder: "Product award for the retries launch", examples: ["Company product award for the retries launch.", "Led the team that won the regional customer-service award."] },
    student: { help: "Scholarships, prizes, competitions, leadership roles. One line each.", placeholder: "Captain of the chess team", examples: ["Captain of the university chess team.", "Scholarship for the top results in first year."] },
    developer: { help: "Prizes, talks and open source work. One line each.", placeholder: "Merged a fix into a library I use", examples: ["Fixed a date bug in an open source library used by thousands of projects.", "Second place at a 48-hour hackathon."] },
  },
  certificates: {
    professional: { help: "Current certifications and licences that matter for the role." },
    student: { help: "Courses and certificates you finished. Add the year." },
    developer: { help: "Certificates for tools you use. Skip ones you would not be asked about." },
  },
  volunteering: {
    professional: { help: "Unpaid roles, causes and community work. Say what you ran or changed." },
    student: { help: "Societies, clubs and causes count: say what you ran or changed." },
    developer: { help: "Mentoring, open source or community work. Say what you ran or changed." },
  },
  interests: {
    professional: { help: "A few real ones. They give people something to ask you about.", placeholder: "Climbing" },
    student: { help: "A few real ones. They give people something to ask you about.", placeholder: "Climbing" },
    developer: { help: "A few real ones. They give people something to ask you about.", placeholder: "Climbing" },
  },
  languages: {
    professional: { help: "Languages you speak, and how well." },
    student: { help: "Languages you speak, and how well." },
    developer: { help: "Languages you speak, and how well." },
  },
  references: {
    professional: { help: "People who can vouch for you. Ask them first." },
    student: { help: "A teacher or a manager who can vouch for you. Ask them first." },
    developer: { help: "People who can vouch for you. Ask them first." },
  },
  custom: {
    professional: { help: "Anything that does not fit elsewhere: publications, talks, courses, patents." },
    student: { help: "Anything that does not fit elsewhere: publications, talks, courses." },
    developer: { help: "Anything that does not fit elsewhere: talks, writing, courses, patents." },
  },
};

export const GUIDE_KEYS = Object.keys(GUIDE);

// The guidance for a screen or part, for an audience. Unknown audience: professional.
export function guide(key, mode = "professional") {
  const set = GUIDE[key] ?? {};
  return set[mode] ?? set.professional ?? {};
}

// The question a writing screen opens with.
export const questionFor = (section, mode) => guide(section, mode).question ?? "";
