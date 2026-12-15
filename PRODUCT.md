# Product

<!-- impeccable:product-schema 1 -->

> Scope: the main app (`src/`, `index.html`). Carried over from the Impeccable redesign
> (`designs/impeccable/PRODUCT.md`) and adjusted for the combined design: Impeccable's
> structure, with a look per audience mode (taste-skill for Student, Emil for
> Professional, Impeccable for Developer) and Emil's interaction work everywhere.
> No one could be interviewed (subagent run, no question tool). Every fact below is
> taken from the briefs or the code in `src/`; items marked *(inferred from brief)*
> were not confirmed by a person.

## Platform

web

## Users

Three audiences, chosen inside the app with the "Resume for" switch *(inferred from brief)*:

- **Students and new graduates** writing a first resume for an internship or first job. Thin work history; education and projects carry the page.
- **Working professionals** updating a resume for an application. Experience leads; the page must survive applicant-tracking systems (single column).
- **Developers** who want projects, stack and GitHub up front, in a two-column layout.

Situation for all three: one person, at a laptop (sometimes a phone), filling in a form while watching the printed page take shape, then printing or saving a PDF to attach to an application.

## Product Purpose

Write a resume in a structured editor, see it live on a true A4 or US Letter sheet, and print it or save it as a PDF. Success is a correct, good-looking one- or two-page PDF without an account, a server, or a template marketplace. Around that core, in the same local-first way: a matching cover letter, several resumes (one per kind of role), backup files, and a simple tracker of where each was sent. These features follow FlowCV, adapted to the no-server promise (see `docs/plans/2026-12-07-flowcv-features.md`).

## Positioning

Local-first: nothing leaves the browser. The audience mode is the mechanism a generic template picker lacks: it reorders sections, swaps the editor's guidance, changes the whole look of the tool and picks the printed template's default, without touching the person's content. Templates are separate from modes: any template works with any mode, and each mode recommends a few.

The look follows the audience *(from brief: "the look can differ according to use case")*:

- **Student:** soft and friendly (taste-skill): Funnel type, mint on a sage desk, round shapes. A first resume should feel approachable, not bureaucratic.
- **Professional:** refined and austere (Emil): Geist, cool greys, hairlines, a black primary button. Quiet confidence for someone with a career to show.
- **Developer:** technical (Impeccable "Form 01"): Public Sans with tabular figures, hard rules, a black band, one orange signal. A tool that reads like a spec sheet.

The structure is the same in all three, so switching mode never moves the layout.

## Operating Context

- Single-page React 19 + Vite 8 app, no backend. Each resume autosaves to its own `localStorage` key: the first keeps `resume:v2`, later ones `resume:v2:<id>`, listed in `resumes:index`. Job applications live in `jobs:v1`. Backups are JSON files the user saves and opens; every stored or imported blob goes through the same normaliser.
- The preview is laid out at the paper's real width (A4 794px, US Letter 816px, at 96dpi; `theme.paper`, chosen under Theme > Page) and scaled to fit; page count and page-break markers mirror the printed pages (12mm top/bottom print margin), measured by laying a hidden copy out in page-tall columns so the browser fragments it exactly as print does. The count is flagged only past the norm: 1 page for Student, 2 otherwise.
- Printing goes through react-to-print; Ctrl/Cmd+P prints only the resume. "Save as PDF" in the browser's print dialog is the PDF path. PDFs printed by the engine also carry the resume's backup as an attachment, so Open file reads them back as an editable resume; browser prints can't attach files, so for those the backup file stays the way back. No text is ever read out of a PDF in the app (that would be import, which needs AI).
- On small screens the editor and preview are two views behind an Edit/Preview switch.

## Capabilities and Constraints

- Audience modes: Student / Professional / Developer (`src/resume/modes.js`): section order, per-mode hints, the recommended templates, and the app's look (tokens scoped by `data-mode` on the app root). Switching never deletes content.
- Printed templates (`src/resume/templates.js`), chosen in the theme panel and saved as `theme.template`: Soft card (student's default), Label rail in one column (professional's), Two columns with a side column (developer's), plus Timetable, Wall label, Steno pad (two columns, side column on the left) and Classic, dealt by Impeccable's concept seed and picked by the owner, and Banner, Ledger, Boxed, Accent and Sidebar (two columns, tinted side panel), redrawn after openly licensed designs and credited in `docs/templates-credits.md`. `auto` follows the mode. Templates are chosen in a gallery (`TemplateGallery.jsx`) that shows each one as a live miniature of the person's own first page, or of the mode's example while the resume is empty; it opens from the Template fact above the preview and from the theme panel. A template owns the layout and side-column sections. Every template uses the colours and font chosen in the theme panel.
- Section tabs with a "has content" marker; roving focus with arrows and Home/End.
- Entry cards (experience, education, projects, certificates): add, remove with a 6-second Undo toast (pauses on hover and focus, swipe to dismiss), move up/down with animated reordering. Each description line becomes a bullet where the section uses bullets.
- Tag lists: skills (chips) and achievements (list).
- Photo upload, centre-cropped and re-encoded to a small JPEG before storage.
- Paper size: A4 (default, and for every resume saved before it) or US Letter, per resume (`theme.paper`), under Theme > Page. Not part of a template's look, so it survives template changes; new resumes start on Letter in Letter countries (browser locale). JSON Resume has no field for it, so a JSON Resume import starts on A4 like any old save.
- Theme popover: nine named palettes, custom primary/accent colours (saveable, removable), five bundled or universal fonts (Instrument Sans, IBM Plex Sans, Source Serif 4, Georgia, Arial).
- Saved status ("Saved in this browser" / storage full error with the recovery step). Clear all asks for confirmation on click or Enter; holding it for two seconds clears at once. Either way the same Undo toast can bring the whole resume back.
- Sections per resume (Add & arrange): hide/show and reorder sections (a custom order is dropped when the mode changes, hidden ones stay hidden), add optional sections (Languages, Volunteering, Interests, References), and custom sections with their own title.
- "Present" checkbox on end dates; `**bold**`, `*italic*` and `[link](url)` in descriptions (rendered as React nodes, safe links only; Ctrl/Cmd+B/I/K).
- Page options in the theme popover: text size, line spacing, side margins, header alignment, photo shape or hidden, and the page language (EN/DE/FR/ES/PT/NL/IT, and right-to-left AR/HE/FA, which mirror the page and fall back to a bundled Noto face for the script) for headings and fixed words.
- Several resumes from the switcher in the top bar: new, duplicate, rename, delete, and save or open a backup file (an import always becomes a new resume).
- Reviewing an agent's changes: a resume opened from a workspace (`open_editor`, `shortlist-resume open`) carries its previous version. The editor lists each change ("Experience › Ledgerline › bullet 2 changed") above the form and marks the changed fields and entries. Keep or Undo each change, or all; Undo puts back the earlier value for that change only and can itself be undone from the toast. Nothing is discarded unless asked: the list stays across reloads until every change is kept or undone.
- Share by link with no server: the resume (photo off by default) is deflate-compressed and base64url-encoded into the URL fragment (`#r=`), which browsers never send to a server; a QR code of the link (PNG/SVG); links over 8,000 characters are refused. Opening one shows a read-only page with Print and "Make a copy to edit" (a new resume, never an overwrite). The engine's `share` / `share_link` makes the same links (`app/src/resume/share.js`).
- Cover letter per resume (Resume | Cover letter | Applications tabs at the top of the editor), in the resume's look; Print prints whichever document is showing.
- Applications: company, role, status, date, job-ad link, resume sent, notes, follow-up date, interviews (date and time, phone/video/onsite/other, notes) and contacts (name, role, email or link); filter by status or by "Follow up due" (a follow-up date on or before today, on an open application), sort by newest or by follow-up date.
- Spellcheck on prose fields only, auto-growing text areas, word counts for the summary (30–80) and letter body (200–400).
- Out of scope by principle: anything needing a server or an AI model (AI writing, PDF/DOCX import, hosted sites). DOCX and plain-text *export* are in: they are built in the browser, with no server.
- Tests (`vitest`) cover the behaviours above and must keep passing.
- The printed templates are in scope for redesign; new ones join templates.js and each mode's recommended list.

## Brand Commitments

- Name: "Shortlist" (the web app); the Claude plugin is "Shortlist for Claude". Renamed from "Custom Resume Generator" on 2026-12-06; the GitHub repository keeps its old name until the owner renames it. Source link to the GitHub repository in the header.
- No other binding brand assets. The old warm-paper editorial look (cream, serif display, ink-blue) remains an anti-reference *(from brief)*.
- The three source designs live, unchanged, in `designs/impeccable/`, `designs/taste/` and `designs/emil/`.

## Evidence on Hand

- Screenshots of the running app only. Seed content for demos: `designs/seed.json` (a sample "Jane Doe" resume).
- The product is an MVP with no users. Never invent user counts, testimonials, ratings, customer logos, or ATS pass-rate claims.

## Product Principles

1. The page is the truth: what the preview shows is what prints, page breaks included.
2. Audience first: the mode switch is a primary decision, not a buried setting.
3. Never lose work: autosave, undo on removal and on clear, confirmation on clear, mode switches that never delete.
4. Local and honest: no accounts, no tracking, no claims the product cannot back.

## Accessibility & Inclusion

Keyboard-complete editor (skip link, tablist semantics, roving focus), 44px touch targets, visible focus, live regions for save status, page count and undo. Keyboard-initiated actions never animate. Under `prefers-reduced-motion` movement is removed but fades and colour changes stay, because they explain state. Every mode meets WCAG AA contrast for text.
