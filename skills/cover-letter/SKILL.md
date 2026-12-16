---
name: cover-letter
description: Writes a cover letter for one job into the Shortlist resume file's letter field, from the resume and the job ad, in 200 to 400 words, without inventing facts; then prints it in the resume's matching look. Use when the user asks for a cover letter, motivation letter or application letter.
---

<!-- Generated from plugin/skills by scripts/sync-skills.js. Edit the source, then run npm run sync:skills. -->

# Write a cover letter

The letter lives in the resume file (`letter`), so it prints with the same name, contacts, fonts and colours as the resume. Write it into the tailored copy for this job (the file `tailor_resume` returned) when there is one.

## Rules

1. **Never invent facts.** Every claim comes from the resume, `career/facts.md` (confirmed entries), or what the user tells you. Don't invent reasons for wanting the job: ask.
2. **200–400 words.** Recruiters skim. One page, always.
3. **Specific beats impressive.** One real example, told well, is worth more than five adjectives.

## Steps

1. **Gather.** The resume (tailored copy if there is one), the job ad, and `career/preferences.md` if it exists. Ask the user two things, in one message: why this company or role (something true and specific), and anything the letter must mention (a referral, relocation, a gap, a start date).
2. **Plan four short paragraphs:**
   - **Opening:** the role, and the one-sentence reason they're a fit. No "I am writing to apply…" opener.
   - **Proof:** the strongest example matching the ad's main need, with the result and the number.
   - **Second proof or fit:** another requirement from the ad, or why this company specifically.
   - **Close:** what they'd like next (a conversation), availability if relevant.
3. **Write it into `letter`:**
   - `company`, `recipient` (a name if the ad gives one; otherwise leave it empty), `address` if known.
   - `greeting`: "Dear <name>," if known; otherwise leave it empty and the page prints a polite default in the page's language.
   - `body`: the paragraphs, separated by blank lines. Inline `**bold**` and links work, but use them rarely.
   - `closing`: e.g. "Kind regards,", or leave it empty for the page language's usual sign-off. Leave `date` empty to print today's date.
   - Match the page language (`theme.language`) if it isn't English.
4. **Check.** Validate. Count the letter's pages (`count_pages` with `letter: true`, or `npx -y shortlist-resume pages <file> --letter`): it must be 1. Count the words in `body` and keep them within 200–400.
5. **Show the user** the letter text, then offer the PDF (`render_pdf` with `letter: true`, or `npx -y shortlist-resume render <file> --letter --out letter.pdf`).
