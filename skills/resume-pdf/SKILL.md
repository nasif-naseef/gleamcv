---
name: resume-pdf
description: Produces the PDF of a Shortlist resume or cover letter exactly as the Shortlist editor previews it, fits it to the right number of pages using page options before cutting words, and checks it the way an applicant tracking system reads it. Use when the user wants the PDF, says it's too long, or asks whether it will pass an ATS.
---

<!-- Generated from plugin/skills by scripts/sync-skills.js. Edit the source, then run npm run sync:skills. -->

# Make the PDF

The engine prints through the Shortlist web app itself, so the PDF matches the editor's preview page for page. Never build a PDF another way.

## Steps

1. **Validate** the file and fix anything that would be dropped.
2. **Count pages** (`count_pages`, or `npx -y shortlist-resume pages <file>`). The norm: students 1 page; everyone else 1–2. A page that's only a few lines long is a sign to tighten.
3. **If it's too long, tighten the layout before the words.** Run `fit_to_pages` (or `npx -y shortlist-resume fit <file> --pages <n>`). It tightens one notch at a time, recounting with the editor's own preview after each: `theme.spacing` (`compact`), then `theme.margins` (`narrow`), then `theme.size` (`small`), and stops at the first fit. It never touches the words. Without `--out` it only reports; show the user what it would change, then write it (`--out <file>`, or `apply: true` with a path in the tool) once they agree.
   If it says `fits: false`, the options alone can't do it and it has changed nothing: only then look at content. Suggest the weakest lines to cut (oldest roles, duty-only bullets, optional sections), and cut only what the user agrees to.
   Tell the user which options changed. If it's much shorter than a page, the reverse steps can make it breathe (`relaxed` spacing, `wide` margins).
4. **Render** (`render_pdf`, or `npx -y shortlist-resume render <file> --out <name>.pdf`). Name the PDF after the person and the target, e.g. `maya-okafor-acme.pdf`. If the result says the preview and the PDF disagree (`match: false`), tell the user; it's a Shortlist bug worth reporting.
5. **ATS check** (`ats_check`, or `npx -y shortlist-resume ats-check <file>`), with the job ad's keywords if there's a target. For each failure, explain it plainly and fix what's in the content (unusual characters, a missing email). A *links* warning means a project's or certificate's link prints only as a clickable icon, so its address isn't in the text: ask whether to write the address into the description (only an address the user gave you); don't invent one. A failure in headings or reading order is a template problem: report it, and suggest the Professional mode in the meantime.
6. **Report** in two or three lines: the file written, the page count, the ATS result, and any layout options you changed.

## The cover letter

Same steps with the letter: `count_pages` / `render_pdf` with `letter: true`, or `--letter` on the command line. It must be one page.

## Sharing a link

When the user wants to send the resume for someone to read rather than attach a PDF, offer a link: `share_link`, or `npx -y shortlist-resume share <file>`. It opens a read-only page in the Shortlist web app, with Print and "Make a copy to edit". The resume is packed into the link itself (after `#`), so nothing is uploaded, but anyone with the link can read the whole resume: say so before giving it. The photo is left out unless they ask (`photo: true`, `--photo`). If `safe` is false the link is too long for chat apps and mail: offer it without the photo, or the PDF instead.

## Fine-tuning by eye

For colours, fonts, photo, section order or anything visual, offer the editor: `open_editor`, or `npx -y shortlist-resume open <file>`. It opens the file as a new resume in the browser. Remind the user to use "Save file" in the editor and to tell you where they saved it, so you can work from the new version.
