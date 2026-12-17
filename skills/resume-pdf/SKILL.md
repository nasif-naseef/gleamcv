---
name: resume-pdf
description: Produces the PDF (or, when a form asks, a Word or plain-text copy) of a GleamCV resume or cover letter exactly as the GleamCV editor previews it, fits it to the right number of pages using page options before cutting words, and checks it the way an applicant tracking system reads it. Use when the user wants the PDF, says it's too long, or asks whether it will pass an ATS.
---

<!-- Generated from plugin/skills by scripts/sync-skills.js. Edit the source, then run npm run sync:skills. -->

# Make the PDF

The engine prints through the GleamCV web app itself, so the PDF matches the editor's preview page for page. Never build a PDF another way.

## Paper size

A resume prints on A4 or US Letter: `theme.paper` (`a4`, the default, or `letter`). Pages are counted and fitted on that paper, so a resume can be one page on A4 and two on Letter. Use Letter when the user is applying in the US or Canada (or asks for it), A4 elsewhere; if the file's paper doesn't fit where they're applying, say so and offer to switch. To try the other paper without changing the file, pass `paper` to `count_pages`, `fit_to_pages` and `render_pdf` (or `--paper letter` on the command line); `fit_to_pages` with `apply` (or `--out`) then writes the paper into the file with the other options.

## Steps

1. **Validate** the file and fix anything that would be dropped.
2. **Count pages** (`count_pages`, or `npx -y gleamcv pages <file>`). The norm: students 1 page; everyone else 1–2. A page that's only a few lines long is a sign to tighten.
3. **If it's too long, tighten the layout before the words.** Run `fit_to_pages` (or `npx -y gleamcv fit <file> --pages <n>`). It tightens one notch at a time, recounting with the editor's own preview after each: `theme.spacing` (`compact`), then `theme.margins` (`narrow`), then `theme.size` (`small`), and stops at the first fit. It never touches the words. Without `--out` it only reports; show the user what it would change, then write it (`--out <file>`, or `apply: true` with a path in the tool) once they agree.
   If it says `fits: false`, the options alone can't do it and it has changed nothing: only then look at content. Suggest the weakest lines to cut (oldest roles, duty-only bullets, optional sections), and cut only what the user agrees to.
   Tell the user which options changed. If it's much shorter than a page, the reverse steps can make it breathe (`relaxed` spacing, `wide` margins).
4. **Render** (`render_pdf`, or `npx -y gleamcv render <file> --out <name>.pdf`). Name the PDF after the person and the target, e.g. `maya-okafor-acme.pdf`. The PDF carries a copy of what it shows as an attachment, so it can be opened again in the editor or passed to these tools as a resume file; the page and the ATS text are unaffected. Anyone who gets the PDF can read that copy (it never holds hidden sections, the cover letter inside a resume, or a hidden photo). If the user doesn't want their data inside the file (they're sending it somewhere they don't trust with more than the page), add `--no-source` (tool: `include_source: false`). If the result says the preview and the PDF disagree (`match: false`), tell the user; it's a GleamCV bug worth reporting.
5. **Data check** (`check_resume`, or `npx -y gleamcv check <file>`): fix the faults it lists (a missing name or contact, a link that cannot open, a job with no dates); its wording hints are questions to put to the user, not edits to make. Then the **ATS check** (`ats_check`, or `npx -y gleamcv ats-check <file>`), with the job ad's keywords if there's a target. For each failure, explain it plainly and fix what's in the content (unusual characters, a missing email). A *links* warning means a project's or certificate's link prints only as a clickable icon, so its address isn't in the text: ask whether to write the address into the description (only an address the user gave you); don't invent one. A failure in headings or reading order is a template problem: report it, and set `theme.template` to `rail` (one column, the safest for ATS) in the meantime.
6. **Report** in two or three lines: the file written, the paper and page count, the ATS result, and any layout options you changed.

## Word or plain text

Some application forms want a Word file or pasted text instead of a PDF. Use `export_resume` with `format: "docx"` and `out` (e.g. `maya-okafor-acme.docx`), or `format: "text"` to get text to paste; on the command line, `npx -y gleamcv export <file> --out <name>.docx` or `--format text`. Both come from the same content as the PDF, in one column, in the page language and section order. Offer them only when the form asks; the PDF stays the one to send.

## The cover letter

Same steps with the letter: `count_pages` / `render_pdf` with `letter: true`, or `--letter` on the command line. It must be one page.

## Sharing a link

When the user wants to send the resume for someone to read rather than attach a PDF, offer a link: `share_link`, or `npx -y gleamcv share <file>`. It opens a read-only page in the GleamCV web app, with Print and "Make a copy to edit". The resume is packed into the link itself (after `#`), so nothing is uploaded, but anyone with the link can read the resume as it prints (hidden sections and the cover letter are left out): say so before giving it. The photo is left out unless they ask (`photo: true`, `--photo`). If `safe` is false the link is too long for chat apps and mail: offer it without the photo, or the PDF instead.

## Fine-tuning by eye

For colours, fonts, photo, section order or anything visual, offer the editor: `open_editor`, or `npx -y gleamcv open <file>`. It opens the file as a new resume in the browser. If you changed the file with `save_resume`, `patch_resume` or `tailor_resume`, the editor also lists what changed since the previous version, and the user can Keep or Undo each change there. Remind the user to use "Save file" in the editor and to tell you where they saved it, so you can work from the new version.
