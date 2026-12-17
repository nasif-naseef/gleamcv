// "Ask your AI about this": a ready prompt the person pastes into their AI. It
// carries only what they wrote in this one part, asks questions before it
// suggests anything, and forbids invented facts. Nothing is sent from here.
const clean = (text) => (text ?? "").trim();
const RULE = "Use only facts I give you. Do not invent numbers, tools, titles or dates. If you need a fact, ask me.";

// What the prompt tells the AI about who the resume is for.
const FOR = {
  student: "I am a student looking for a first job or internship.",
  professional: "I am looking for my next job.",
  developer: "I am looking for a job in tech.",
};

export function experiencePrompt({ postname, company, expdesc }, mode = "professional") {
  return [
    "I'm writing the Experience part of my resume. Here is one job.",
    FOR[mode] ?? FOR.professional,
    "",
    `Job title: ${clean(postname) || "(not written yet)"}`,
    `Company: ${clean(company) || "(not written yet)"}`,
    "What I wrote so far:",
    clean(expdesc) || "(nothing yet)",
    "",
    "Ask me questions, one at a time, about what changed because of my work: numbers, time saved, people helped, things that got better.",
    "Then suggest three to five points. Start each with a different action word and end with the result.",
    RULE,
  ].join("\n");
}

export function summaryPrompt({ userdesc, subtitle }, mode = "professional") {
  return [
    "I'm writing the summary at the top of my resume.",
    FOR[mode] ?? FOR.professional,
    "",
    `What I do: ${clean(subtitle) || "(not written yet)"}`,
    "What I wrote so far:",
    clean(userdesc) || "(nothing yet)",
    "",
    "Ask me questions, one at a time, about who I am, what I do well and what I want next.",
    "Then suggest two versions, each two or three sentences, in plain words.",
    RULE,
  ].join("\n");
}

export const PROMPTS = { experience: experiencePrompt, summary: summaryPrompt };

// What to ask instead when a live session is connected: the AI can already see the resume.
export const LIVE_ASK = {
  experience: "Help me write the points for this job. Ask me questions first, and use only facts I give you.",
  summary: "Help me write the summary at the top of my resume. Ask me questions first, and use only facts I give you.",
};
