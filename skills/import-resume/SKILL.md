---
name: import-resume
description: Turns an existing resume or CV (PDF, Word document, text, a LinkedIn data export, or a JSON Resume file) into a Shortlist resume file, word for word, then proves nothing was lost or added by comparing the two. Use when the user already has a resume and wants it in Shortlist, to edit it, tailor it or print it in a new look.
---

<!-- Generated from plugin/skills by scripts/sync-skills.js. Edit the source, then run npm run sync:skills. -->

# Import an existing resume

An import is a copy, not a rewrite. The user's words go into `resume.json` as they are; improving them is a separate step they choose afterwards.

## Rules

1. **Copy, don't improve.** Keep every line's wording, numbers and dates as written. Fix only what the conversion broke: words split across lines, hyphenation at line ends, bullets glued together. Don't add, drop, merge or reword anything.
2. **Never invent facts.** If something is unclear in the source (a date range, which employer a bullet belongs to), ask; don't guess.
3. **Prove it.** Compare the result with the source before saying it's done (step 5), and show the user anything the comparison flags.
4. **Ask before replacing.** If `resume.json` already exists, write `resume.imported.json` instead, unless the user says to replace it.

## Steps

1. **Read the source.**
   - **A PDF Shortlist printed:** try `validate_resume` with its path first (or `npx -y shortlist-resume validate cv.pdf`). If it says the format is `pdf`, the PDF carries the resume itself: no import needed. Save it as a resume file with `save_resume`, or use the PDF's path directly. If it says the PDF has no Shortlist resume data, read it as any other PDF.
   - **PDF:** `pdf_text`, or `npx -y shortlist-resume text old-cv.pdf`. A scanned PDF has no text layer: the tool then reports a warning (the command exits 1, and `compare` refuses the file), and you should ask for a Word or text version instead of guessing from nothing.
   - **Word, Pages or similar:** read it with your own tools, or ask the user to save it as PDF or plain text. Keep the text you read: it's the source for step 5.
   - **LinkedIn data export** (a folder or zip of CSV files): `Profile.csv` (name, headline, summary), `Positions.csv` (roles), `Education.csv`, `Skills.csv`, plus `Certifications.csv`, `Languages.csv`, `Projects.csv`, `Honors.csv` and `Volunteering.csv` when present.
   - **Pasted text:** save it as `old-resume.txt` first, so there is a source to compare against.
   - **JSON Resume file** (a `basics` and `work` object, from another resume builder or exporter): Shortlist reads it directly, so skip the mapping. Validate it as it is, then print it (`render_pdf`) and compare the PDF with the file to show the user what came across.
2. **Read the format** once (`resume_format`, or `npx -y shortlist-resume format`), and pick the mode from the source's own structure: experience-led is `professional`, education-led is `student`, projects-led with a GitHub link is `developer`. Say which in one line.
3. **Map every part of the source** to a field. Name, headline, summary and contacts go in `info`. Roles go in `experience`, with each bullet on its own line in `expdesc`. Then `education`, `skills` (one entry per skill), `certificates`, `projects` and `achievements`. Anything with no matching section becomes a custom section with the source's own heading, rather than being dropped. Keep the source's order of entries. Write dates as the source does; a current role's end date is `Present`.
4. **Write and validate** `resume.json` (`validate_resume`, or `npx -y shortlist-resume validate resume.json`). Fix anything it would drop or change.
5. **Compare** the source with the result (the tool reads only files inside the resume folder, so copy the old CV there first if it is elsewhere) (`compare_resumes`, or `npx -y shortlist-resume compare old-cv.pdf resume.json`):
   - **Lines not covered:** each one is either lost (put it back) or a line the source split differently (check it is there, then ignore it).
   - **Numbers or names only in the resume:** these must not exist after an import. Find where they came from and remove them, unless they're a true fix of a broken conversion.
   Run it again until only explained items are left, and tell the user what those are.
6. **Show the result:** the mode, the sections and entry counts, and the page count (`count_pages`, or `npx -y shortlist-resume pages resume.json`). Offer next steps: a critique (critique-resume), stronger bullets (improve-bullets), tailoring to a job (tailor-resume), opening it in the visual editor (`open_editor`, or `npx -y shortlist-resume open resume.json`), or remembering these facts for next time (career-memory, which saves imported facts as unconfirmed until the user checks them).
