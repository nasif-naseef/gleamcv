// "Ask your AI about this": what the person sends their AI about one part of the resume.
//
// Two ways, both written here so they say the same thing:
// - promptFor(kind, data, mode): a whole prompt to paste into any AI chat. It carries only what
//   they wrote in this one part.
// - messageFor(request, code, extra): for a connected AI, which opens the resume itself. It carries the
//   session code and what they are asking about; none of the resume's text.
// Both ask questions before suggesting anything, and forbid invented facts.
import { toPlainText } from "../../resume/plaintext";

const clean = (text) => (text ?? "").trim();
const RULE = "Use only facts I give you. Do not invent numbers, tools, titles or dates. If you need a fact, ask me.";

// What the prompt tells the AI about who the resume is for.
const FOR = {
  student: "I am a student looking for a first job or internship.",
  professional: "I am looking for my next job.",
  developer: "I am looking for a job in tech.",
};

// The resume as text with no way to reach the person in it: an AI does not need that to judge the words.
const withoutContacts = (resume) => toPlainText({ ...resume, info: { ...resume.info, email: "", contact: "", address: "", github: "", linkedin: "", portfolio: "" } });

const named = (what, ...names) => {
  const said = names.map(clean).filter(Boolean).join(", ");
  return said ? `${what} (${said})` : what;
};

// about(data): the part, in the person's words, with the name of the entry.
// intro: how the prompt opens. rows(data): [label, text] of that part. wrote(data): their own writing.
// ask: what to ask, then what to give back.
const PARTS = {
  summary: {
    about: () => "the summary at the top of my resume",
    intro: "I'm writing the summary at the top of my resume.",
    rows: (d) => [["What I do", d.subtitle]],
    wrote: (d) => d.userdesc,
    ask: ["Ask me questions, one at a time, about who I am, what I do well and what I want next.", "Then suggest two versions, each two or three sentences, in plain words."],
  },
  experience: {
    about: (d) => named("one job in my Experience", d.postname, d.company),
    intro: "I'm writing the Experience part of my resume. Here is one job.",
    rows: (d) => [["Job title", d.postname], ["Company", d.company]],
    wrote: (d) => d.expdesc,
    ask: [
      "Ask me questions, one at a time, about what changed because of my work: numbers, time saved, people helped, things that got better.",
      "Then suggest three to five points. Start each with a different action word and end with the result.",
    ],
  },
  projects: {
    about: (d) => named("one project on my resume", d.name),
    intro: "I'm writing about one project on my resume.",
    rows: (d) => [["Project", d.name], ["Made with", d.tech]],
    wrote: (d) => d.desc,
    ask: ["Ask me questions, one at a time, about what it is for, what I did myself and what came of it.", "Then suggest two or three points in plain words."],
  },
  education: {
    about: (d) => named("one school on my resume", d.course, d.school),
    intro: "I'm writing the Education part of my resume. Here is one school.",
    rows: (d) => [["School", d.school], ["Course", d.course]],
    wrote: (d) => d.ach,
    ask: ["Ask me questions, one at a time, about results, prizes, projects, clubs and modules that fit the jobs I want.", "Then suggest up to three points, and tell me if this part is better left short."],
  },
  skills: {
    about: () => "the skills on my resume",
    intro: "I'm choosing the skills for my resume.",
    rows: () => [],
    wrote: (d) => d.skills?.join(", "),
    ask: ["Ask me questions, one at a time, about the tools I use, how often, and the jobs I want.", "Then suggest which skills to keep, add or drop, and the order. Add only skills I tell you I have."],
  },
  letter: {
    about: (d) => named("my cover letter", d.recipient, d.company),
    intro: "I'm writing a cover letter.",
    rows: (d) => [["To", d.recipient], ["Company", d.company]],
    wrote: (d) => d.body,
    ask: ["Ask me questions, one at a time, about the job, why I want it and what I have done that fits.", "Then suggest a letter of three short paragraphs that sounds like me."],
  },
  // The whole resume, for the check before saving. A pasted prompt leaves the contacts out.
  resume: {
    about: () => "my whole resume",
    intro: "Here is my resume.",
    rows: () => [],
    said: "The resume:",
    wrote: withoutContacts,
    ask: ["Read it as a recruiter would and tell me the three most useful things to fix, the most important first.", "Change nothing until I say which ones to do."],
  },
  // One application on the list: { role, company, ad, resume }.
  tailor: {
    about: (d) => named("making my resume fit one job", d.role, d.company),
    intro: "I want my resume to fit one job better.",
    rows: (d) => [["Job", [d.role, d.company].map(clean).filter(Boolean).join(", ")]],
    said: "My resume:",
    wrote: (d) => withoutContacts(d.resume),
    ask: ["Tell me what the ad asks for that my resume does not show, and ask me whether I have done it.", "Then suggest what to reword, move up or leave out. Keep every fact as it is."],
    extra: (d) => `The job ad:\n${clean(d.ad) || "(I will paste it here)"}`,
  },
};
export const ASK_KINDS = Object.keys(PARTS);

export function promptFor(kind, data, mode = "professional") {
  const part = PARTS[kind];
  return [
    part.intro,
    FOR[mode] ?? FOR.professional,
    "",
    ...part.rows(data).map(([label, text]) => `${label}: ${clean(text) || "(not written yet)"}`),
    part.said ?? "What I wrote so far:",
    clean(part.wrote(data)) || "(nothing yet)",
    "",
    ...(part.extra ? [part.extra(data), ""] : []),
    ...part.ask,
    RULE,
  ].join("\n");
}

// What the session tells the AI (hosted/src/live.js keeps these short: part 40, about 300, want 600 characters).
export function requestFor(kind, data = {}) {
  const part = PARTS[kind];
  return { part: kind, about: part.about(data).slice(0, 300), want: [...part.ask, RULE].join(" ").slice(0, 600) };
}

export const messageFor = ({ about, want }, code, extra) =>
  [`Use GleamCV to help me with ${about}. My resume is open in the editor now.`, `My GleamCV session code: ${code}`, "", want, ...(extra ? ["", extra] : [])].join("\n");
// What a connected AI cannot read from the resume itself: the job ad.
export const extraFor = (kind, data) => PARTS[kind].extra?.(data);
