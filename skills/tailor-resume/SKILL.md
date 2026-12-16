---
name: tailor-resume
description: Tailors a Shortlist resume to one job ad. Writes a copy made by `tailor_resume`, never the master; reorders and rewrites toward the ad's own words without adding facts, reports keyword coverage, and checks the printed PDF. Use when the user shares a job ad, posting or URL and wants their resume fitted to it.
---

<!-- Generated from plugin/skills by scripts/sync-skills.js. Edit the source, then run npm run sync:skills. -->

# Tailor a resume to a job ad

## Rules

1. **Never invent facts.** Tailoring changes emphasis and wording, never the truth. Don't add a skill, tool, title, number or responsibility the user didn't give you. If the ad wants something they might have, ask. Don't narrow or stretch a claim toward the ad either: if the master says "failed payments", don't write "failed card payments" because the ad is about cards.
2. **Work on a copy.** Make a copy for this job: `tailor_resume` names it from the company and role and returns the file's name (use that name below; say `resume.acme-corp.json` only as an example of what it makes). Never change the master `resume.json` unless asked. With the MCP tools, make the copy with `tailor_resume` (it records the master and the job) and edit it with `patch_resume`. Afterwards, tell the user they can review your changes in the editor (`open_editor`): it lists each change against the previous version, with Keep or Undo.
3. **Keep it theirs.** Take the ad's words only where they are true, and keep the person's own specific wording around them. Don't pad with the ad's stock phrases; read each changed line back and ask whether it still sounds like the person. Never promise to beat an AI detector.
4. **Check the result.** Validate, count pages, and run the ATS check with the ad's keywords before calling it done.
5. **Fetch only what the user gave you.** If they give a URL, fetch that page only.

## Steps

1. **Get the ad.** A pasted text, a file, or a URL the user gave. Save it as `career/ads/<company>-<role>.md` if a `career/` folder exists (or offer to start one) so follow-ups can use it.
2. **Read the master** (`resume.json`, or ask where it is) and `career/MEMORY.md` if it exists. Confirmed facts in `career/facts.md` may be used; unconfirmed ones only after asking.
3. **Analyse the ad.** List, briefly:
   - the role's 3–5 main responsibilities,
   - must-have requirements and nice-to-haves,
   - the ad's own words for skills and tools (these are the keywords: 8–15 of them, exactly as written).
4. **Match honestly.** For each requirement: evidence in the resume (quote the line), evidence the user might have (ask), or a real gap. Show this to the user as a short table. Ask about the "might have" items before writing.
5. **Write the copy.**
   - Mode: the one that fits the role (professional for most; developer for engineering roles that value projects; student for internships and graduate jobs).
   - Headline: the ad's job title, if it's true for the user.
   - Summary: rewritten for this role, 30–80 words.
   - Order: put the most relevant entries and bullets first within each section; use `sections.order` to move a section up if it matters more here.
   - Wording: use the ad's words where they describe what the user really did ("CI/CD" if the ad says CI/CD and they built pipelines). Don't stuff keywords.
   - Cut or hide (`sections.hidden`) what doesn't help, to keep the length right. Hidden content isn't deleted.
6. **Check.** Validate; count pages (students one, others up to two); run the ATS check with the keywords (`ats_check` with `keywords`, or `npx -y shortlist-resume ats-check <the copy> --keywords "a, b, c"`). Fix failures.
   See which of the ad's names and repeated words the copy still lacks (`match_job_ad` with the ad text, or `npx -y shortlist-resume match <the copy> ad.txt`). Add a missing term only where it is true of the person's work; never to fill a gap.
   Then compare the copy with the master (`compare_resumes`, or `npx -y shortlist-resume compare resume.json <the copy>`). Every number or name it lists as only in the copy must come from the user; remove it if not. Lines it lists as missing should be ones you cut on purpose.
7. **Report** in a few lines: what you changed and why, keyword coverage (found and missing), and any gaps the user should be ready to talk about. Missing keywords stay missing unless the user confirms they're true.
8. **Offer next steps:** the PDF (resume-pdf skill), a cover letter for this ad (cover-letter skill), and logging the application (track-applications skill).
