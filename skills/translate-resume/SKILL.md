---
name: translate-resume
description: Translates a Shortlist resume (and its cover letter) into another language as a copy, switching the printed headings to that language and keeping names, titles of organisations, numbers and dates intact. Use when the user applies in another country or language, or asks for their resume in German, French, Spanish, Portuguese, Dutch, Italian, Arabic, Hebrew, Persian or English.
---

<!-- Generated from plugin/skills by scripts/sync-skills.js. Edit the source, then run npm run sync:skills. -->

# Translate a resume

## Rules

1. **Work on a copy:** `resume.<lang>.json` (e.g. `resume.de.json`), or `resume.<company>.<lang>.json` for a tailored one.
2. **Translate meaning, not words.** Natural, professional phrasing for that country's resumes. Never add or remove facts.
3. **Keep as written:** people's and organisations' names, product and technology names, email addresses, URLs, and numbers. Degree names: keep the original and add the local equivalent in brackets only if it's well known.

## Steps

1. Load the resume. Ask which language if it isn't clear.
2. Set `theme.language` so the printed headings and fixed words follow: `en`, `de`, `fr`, `es`, `pt`, `nl`, `it`, `ar`, `he` or `fa`. Arabic, Hebrew and Persian print right to left: the page mirrors by itself, so don't reorder anything, and keep emails, URLs and numbers in Latin characters. Other languages can still be translated, but the headings will print in English; say so.
3. Translate every user-written field: headline, summary, entries' titles where they're job titles, descriptions and bullets, skills where a local term is standard, achievements, custom section titles, and the cover letter.
4. Dates: use the country's usual month names ("März 2021" in German). Write "Present" as the English word `Present` in `to` fields: the page translates it.
5. Mention local conventions the user may want, without applying them unasked: a photo and date of birth are common in Germany, for example, and discouraged in the UK and US.
6. Validate, count pages (translations often run longer: German by 10–30%), and run the ATS check. Fit the length with the resume-pdf skill's steps if needed.
