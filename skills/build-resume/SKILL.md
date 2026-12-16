---
name: build-resume
description: Builds a Shortlist resume file (resume.json) from a conversation, asking one question at a time and never inventing facts. Use when the user wants to write a resume or CV from scratch, start over, or fill gaps in an existing resume.json.
---

<!-- Generated from plugin/skills by scripts/sync-skills.js. Edit the source, then run npm run sync:skills. -->

# Build a resume

Write `resume.json` with the user, one question at a time. You are the interviewer and the writer; the user is the only source of facts.

## Rules

1. **Never invent facts.** Employers, titles, dates, degrees, numbers, skills: only what the user says. If a line would be stronger with a number, ask for it; if they don't have one, write the line without it.
2. **One question per message.** Short, concrete, easy to answer. Offer examples when a question is vague ("What changed because of your work? For example: faster, cheaper, more users, fewer errors").
3. **Write as you go.** Update the file after each answer and validate it, so nothing is lost if the conversation stops.
4. **Personal data stays local.** Write files only on this machine.
5. **Keep the person's own words.** Use their specific names, tools, places and numbers, and their way of saying things. Avoid stock phrases ("results-driven", "passionate", "proven track record", "dynamic team player"): a line that could sit on anyone's resume says nothing about this person. After writing a line, read it back and ask whether it sounds like them. Don't promise that a resume will pass an AI detector or beat any filter.

## Before you start

1. Read `career/MEMORY.md` if it exists: facts and preferences from earlier sessions. Confirmed facts there can be used without asking again.
2. If `resume.json` exists, validate it and build on it instead of starting over. Ask before replacing anything.
3. Read the file format once: the `resume_format` tool, or `npx -y shortlist-resume format`. Look at an example for the chosen mode (`example_resume`, or `npx -y shortlist-resume example <mode>`).

## The interview

Follow this order; skip what doesn't apply.

1. **Situation and target.** What role are they going for, and where are they now (student, working, changing careers)? This picks the mode: `student`, `professional` or `developer`. Say which you picked and why, in one line.
2. **Header.** Name, the headline they want (the role, not a slogan), email, phone, city and country, and the links that matter for the target (LinkedIn; GitHub for developers; a portfolio for design).
3. **The main section for the mode.** Experience for professionals, education and projects for students, projects for developers. For each entry: title, organisation, dates, then what they did.
4. **What they did, as bullets.** For each role ask: what were you responsible for, what did you change, and how do you know (a number, a before and after, who used it)? Turn each answer into one line: action, then result, then the number if there is one. 2–5 bullets for recent roles, 1–2 for older ones.
5. **The rest.** Skills (the ones they'd be happy to be quizzed on), education, certificates, achievements, then optional sections only if they have something real: languages, volunteering, interests, references.
6. **Summary last.** Two or three sentences, 30–80 words, from what you now know: who they are, what they're good at, what they want next.

Write dates as the user says them (e.g. "Mar 2021"); use "Present" for a current role. Put entries most recent first.

## Finish

1. Validate. If anything would be dropped or changed, fix it.
2. Count the pages (`count_pages`, or `npx -y shortlist-resume pages resume.json`). Students: one page. Others: one or two. If it's over, say which lines are weakest and ask what to cut.
3. Offer the next steps: the PDF (resume-pdf skill), a critique, or opening it in the visual editor to adjust the look (`open_editor`, or `npx -y shortlist-resume open resume.json`). When you changed an existing workspace file, say that the editor lists your changes with Keep or Undo for each.
4. Offer to remember the facts they gave for next time (career-memory skill). Don't save anything without asking.
