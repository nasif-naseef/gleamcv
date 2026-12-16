// "Ask your AI about this": a ready prompt the person pastes into Claude or
// ChatGPT. It carries only what they wrote in this one entry, asks questions
// before suggesting anything, and forbids invented facts.
const clean = (text) => (text ?? "").trim();

export function experiencePrompt({ postname, company, expdesc }) {
  const lines = [
    "I'm writing the Experience part of my resume. Here is one job.",
    "",
    `Job title: ${clean(postname) || "(not written yet)"}`,
    `Company: ${clean(company) || "(not written yet)"}`,
    "What I wrote so far:",
    clean(expdesc) || "(nothing yet)",
    "",
    "Ask me questions, one at a time, about what changed because of my work: numbers, time saved, people helped, things that got better.",
    "Then suggest three to five points. Start each with a different action word and end with the result.",
    "Use only facts I tell you. Do not invent numbers, tools or titles.",
  ];
  return lines.join("\n");
}
