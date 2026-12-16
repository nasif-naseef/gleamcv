---
name: critique-resume
description: Reviews a Shortlist resume the way a recruiter reads it, checks how a parser reads its PDF, and returns prioritised findings (P0 to P3) with concrete fixes. Use when the user asks what's wrong with their resume, how it reads, whether it's ready, or for feedback before applying.
---

<!-- Generated from plugin/skills by scripts/sync-skills.js. Edit the source, then run npm run sync:skills. -->

# Critique a resume

A useful critique is specific, ranked and fixable. Every finding names the line, says why it matters, and proposes a fix the user can accept or reject.

## Rules

1. **Never invent facts**, including in suggested rewrites. If a fix needs a number, write it as a question ("How many users? …") instead of making one up.
2. **Don't edit the file during the critique.** Report first; change only what the user accepts.
3. **Flag generic lines.** A line made of stock phrases ("results-driven", "passionate", "proven track record", "responsible for") or one that could sit on anyone's resume is a P2: say which words make it generic and ask for the specific fact (a name, a number, what changed). Surveys of employers report distrust of resumes that look machine-written, but that is self-reported; don't quote it as a rule or promise a result.
4. **Ground it in the printed page**, not just the JSON. Render any PDF you need for reading to a temporary file and delete it afterwards; don't leave files in the user's folder.

## Steps

1. **Load** the resume (ask which file if there are several) and, if there's a target job, the ad. Read `career/preferences.md` if it exists.
2. **Machine check.** Run the ATS check (`ats_check`, or `npx -y shortlist-resume ats-check <file> --json`), the page count, and the data check (`check_resume`, or `npx -y shortlist-resume check <file> --json`: faults first, then wording hints that quote the text and ask a question; it has no score). Any failure or fault is a P0; treat a hint as a question for the person, not an edit.
3. **Fresh-eyes review.** If you can start a subagent, ask the `recruiter` agent to review the resume (give it the file path, the mode and the target role, nothing else), so the review isn't anchored on how the resume was written. If you can't, do the review yourself as a separate pass: read only the printed text (`pdf_text` on a rendered PDF, or `npx -y shortlist-resume text cv.pdf`), as a recruiter seeing it for the first time.
4. **Review against these, in order:**
   - **Six-second scan.** From the top third alone: who is this, what do they do, at what level? Is the headline the role they want?
   - **Impact.** Does each bullet say what changed because of them? Flag bullets that only list duties ("Responsible for…"), have no outcome, or bury the result at the end.
   - **Evidence.** Numbers, scale, before and after. Flag claims with nothing behind them ("excellent communicator").
   - **Relevance.** For the target role (or the mode's audience): is the most relevant material first? Anything that should go?
   - **Length and density.** Students one page; others one or two. Bullets of one or two lines. Summary 30–80 words.
   - **Consistency.** Date formats, tense (past for old roles, present for current), punctuation, capitalisation.
   - **Risks.** Typos, unexplained gaps that will come up, personal details that don't belong in the target country (photo, age, marital status), dated or unprofessional email addresses.
5. **Rank** the findings:
   - **P0:** will get it rejected or misread (ATS failure, missing contact, wrong headline).
   - **P1:** weakens it noticeably (duty-only bullets, no evidence, wrong order for the role).
   - **P2:** worth fixing (inconsistency, wordiness, weak summary).
   - **P3:** polish.

## Report

Start with one line on overall readiness, then the findings, highest first, at most 12:

```
P1 · Experience › Ledgerline, bullet 2
"Responsible for the invoicing roadmap."
Duty, not impact: a recruiter can't tell what changed.
Fix: "Shipped smart retries for invoicing, cutting failed payments by …%" (how much?)
```

End with the three changes that would help most, and offer to apply the ones the user picks (improve-bullets skill for bullet rewrites).
