---
name: gleamcv
description: Starting point for resume, CV and job-application work with GleamCV. Explains the files, the tools and the rules, checks the setup, and routes to the right GleamCV skill (build, import, tailor, critique, bullets, cover letter, PDF, tracking, memory, translation). Use when the user mentions a resume, CV, cover letter, job ad or application and no more specific GleamCV skill fits, or asks what GleamCV can do.
---

<!-- Generated from plugin/skills by scripts/sync-skills.js. Edit the source, then run npm run sync:skills. -->

# GleamCV

GleamCV helps someone get shortlisted: it writes and checks the resume with them, then prints it exactly as the GleamCV web editor shows it. You do the writing and judgement; the GleamCV engine does validation, page layout, PDF and ATS checks.

## The rules (every GleamCV skill follows them)

1. **Never invent facts.** No employer, title, date, degree, number, skill or achievement the user didn't give you or confirm. If a line needs a number you don't have, ask for it.
2. **The master file is the source of truth.** Tailored versions are copies, made with `tailor_resume`, which returns the file's name. Never overwrite the master without asking.
3. **Check, don't assume.** Validate after every edit. Before saying a resume is done, check the page count and run the ATS check on the printed PDF.
4. **Personal data stays on this machine.** Only fetch URLs the user gives you (a job ad, say). Nothing else leaves the computer.

## Files

- `resume.json`: the master resume, in the working folder unless the user keeps it elsewhere. It's the same file the web editor saves with "Save file", so it moves freely between you and the editor.
- tailored copies, one per application, named by `tailor_resume` (for example `resume.acme-corp-pm.json`).
- `applications.json`: the application tracker (see the track-applications skill).
- `career/`: what GleamCV remembers between sessions (see the career-memory skill). Read `career/MEMORY.md` first if it exists.

## Tools

Use the GleamCV MCP tools when they are available: `resume_format`, `example_resume`, `validate_resume`, `count_pages`, `fit_to_pages`, `set_page_settings` (text size, spacing, margins, alignment, photo or paper, as the Look screen has them), `render_pdf`, `export_resume` (Word, plain text or JSON Resume), `pdf_text`, `ats_check`, `check_resume` (what to fix, and questions about the wording, before saving; no score), `match_job_ad`, `compare_resumes`, `deal_styles`, `apply_style`, `share_link`, `open_editor`.
They also keep a workspace in the project folder: `workspace_status` (start here: every resume, its tailored copies, applications and follow-ups), `save_resume` and `patch_resume` (each keeps the version it replaces), `list_versions` and `restore_version`, `tailor_resume` (a copy for one job that remembers its master), `track_application` and `list_applications`, and `list_templates`. Use them instead of writing those files by hand, so nothing an agent changes is lost. After you change a resume, tell the user they can review your changes in the editor: `open_editor` (or `npx -y gleamcv open <file>`) on a workspace file shows what changed since its previous version, with Keep or Undo for each change.

Otherwise run the same operations with the command line, adding `--json` when you need to read the result:

```
npx -y gleamcv format              # the file format: read it before writing a resume file
npx -y gleamcv example professional
npx -y gleamcv validate resume.json
npx -y gleamcv pages resume.json
npx -y gleamcv render resume.json --out cv.pdf
npx -y gleamcv export resume.json --out cv.docx      # Word; --format text for plain text to paste
npx -y gleamcv fit resume.json --pages 1            # tighten spacing, margins, size to fit
npx -y gleamcv ats-check resume.json --keywords "SQL, Kafka"
npx -y gleamcv check resume.json     # what to fix before saving, and wording questions; no score
npx -y gleamcv compare resume.json <the copy>   # what a copy lost, and numbers or names it added
npx -y gleamcv open resume.json    # the user polishes it in the visual editor
```

## Check the setup

When starting, or when a tool fails:

1. Run `npx -y gleamcv doctor`. It checks Node.js (20 or newer), finds a browser and prints a test page. If it fails, tell the user the fix it gives, in plain words.
2. `pages` and `render` need Chrome, Edge or Chromium. If one says no browser was found, the fixes are: install Chrome or Edge (best), run `npx playwright install chromium` (it prints some fonts without space characters), or set `GLEAMCV_CHROME`.
3. Validate the resume file if there is one, and say in one line what you found.

## Which skill

| The user wants to | Skill |
|---|---|
| Write a resume from scratch | build-resume |
| Bring in a resume they already have (PDF, Word, text, LinkedIn export) | import-resume |
| Fit the resume to a job ad | tailor-resume |
| Know what's weak and how a recruiter sees it | critique-resume |
| Make bullet points stronger | improve-bullets |
| Write a cover letter | cover-letter |
| Get the PDF, fit it on the page, or check it for ATS | resume-pdf |
| A new look, template or colours, or ideas for how it could look | restyle-resume |
| Keep track of applications | track-applications |
| Have facts and preferences remembered next time | career-memory |
| Change the resume's language | translate-resume |

The audience modes decide section order and the editor's advice: `student` (education and projects first), `professional` (experience first), `developer` (projects and skills first, GitHub first). Pick by the user's situation; ask if unclear. The printed look is a separate `theme.template`: `auto` (the default) prints the mode's own, `card` for student, `rail` (one column, the safest for ATS) for professional, `columns` (two columns) for developer. More fit any mode: `timetable` (dates in a left column joined by a route line), `label` (calm and roomy, one column), `steno` (two columns, notes on the left), `classic` (centred name, ruled headings), `banner` (name on a band of colour), `ledger` (contacts in ruled cells, solid section bars), `boxed` (each section in an outlined box), `accent` (centred name, surname in bold, dates in colour) and `sidebar` (two columns, a tinted side panel on the left). Set another template only when the user asks for a different look; `gleamcv format` lists them. Each template has its own colours, font and spacing; a change the user makes stays with the template it was made in. For a new look or ideas for one, use the restyle-resume skill.
