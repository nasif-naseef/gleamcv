# Product

<!-- impeccable:product-schema 1 -->

> Scope: the whole product on one Cloudflare Pages address (gleamcv.pages.dev): the editor, the landing and privacy pages,
> the page a share link opens, the hosted MCP server and live AI sessions, and the npm package,
> plugin and skills that share the engine. The contract for the current redesign is
> `docs/plans/2026-12-16-window-light.md`; every fact below is taken from it or from the code.
> Items marked *(inferred)* were not confirmed by a person.

## Platform

web

## Users

Three audiences, one look. The app asks once what the resume is for (first job, next job, tech job, or bring in an old resume) and picks a template and section order to suit; the person can change either:

- **Students and new graduates** writing a first resume for an internship or first job. Thin work history; education and projects carry the page.
- **Working professionals** updating a resume for an application. Experience leads; the page must survive applicant-tracking systems (single column).
- **Developers** who want projects, stack and GitHub up front, in a two-column layout.

Situation for all three: one person, at a laptop (sometimes a phone), filling in a form while watching the printed page take shape, then printing or saving a PDF to attach to an application.

## Product Purpose

Write a resume in a structured editor, see it live on a true A4 or US Letter sheet, and print it or save it as a PDF. Success is a correct, good-looking one- or two-page PDF without an account or a template marketplace. Around that core, in the same local-first way: a matching cover letter, several resumes (one per kind of role), backup files, and a simple tracker of where each was sent. These features follow FlowCV, adapted to keep resumes on the device (see `docs/plans/2026-12-07-flowcv-features.md`).

## Positioning

Local-first: the resume stays in the browser. It leaves in two cases, and the product says so wherever it makes a promise: a share link carries it after the `#`, which browsers never send, and a live AI session keeps one copy on the server until 30 minutes after its page closes (12 hours at most), then deletes it. The hosted `/mcp` endpoint stores nothing. Old PDF, Word and LinkedIn files are read on the device and never uploaded. The audience mode (student, professional, developer) is data, not a look: it reorders sections, swaps the writing hints and picks the template to suggest, without touching the person's content. Templates are separate from modes: any template works with any mode.

There is one look for everyone, called window light (`DESIGN.md`): a resume page on a desk, lit through a window, tinted by the resume's colour. Light or dark follows the device; the landing page opens dark.

- Saved status ("Saved in this browser" / storage full error with the recovery step). Clear all asks for confirmation on click or Enter; holding it for two seconds clears at once. Either way the same Undo toast can bring the whole resume back.
- Sections per resume (Add & arrange): hide/show and reorder sections (a custom order is dropped when the mode changes, hidden ones stay hidden), add optional sections (Languages, Volunteering, Interests, References), and custom sections with their own title.
- "Present" checkbox on end dates; `**bold**`, `*italic*` and `[link](url)` in descriptions (rendered as React nodes, safe links only; Ctrl/Cmd+B/I/K).
- Page options in the theme popover: text size, line spacing, side margins, header alignment, photo shape or hidden, and the page language (EN/DE/FR/ES/PT/NL/IT, and right-to-left AR/HE/FA, which mirror the page and fall back to a bundled Noto face for the script) for headings and fixed words.
- Several resumes from the switcher in the top bar: new, duplicate, rename, delete, and save or open a backup file (an import always becomes a new resume).
- Reviewing an agent's changes: a resume opened from a workspace (`open_editor`, `gleamcv open`) carries its previous version. The editor lists each change ("Experience › Ledgerline › bullet 2 changed") above the form and marks the changed fields and entries. Keep or Undo each change, or all; Undo puts back the earlier value for that change only and can itself be undone from the toast. Nothing is discarded unless asked: the list stays across reloads until every change is kept or undone. An edit a live AI makes also shows in the undo toast, whose Undo takes back that edit and keeps what was typed since; under the AI's changes, the person's own changes are listed with Undo too (one change log per resume, `app/src/resume/changelog.js`, kept across reloads by `changelogStore.js`; a full device drops it before it would stop the resume saving). The person's own changes are always one press away: the save status in the top bar opens "Your changes", newest first with Undo, whether or not an AI change is waiting ("No changes yet" when there are none); with an AI change waiting, the same place in the bar says "N changes to review" and opens the review, which turns into Your changes once nothing is left to review.
- Share by link (nothing is uploaded): the resume (photo off by default) is deflate-compressed and base64url-encoded into the URL fragment (`#r=`), which browsers never send to a server; a QR code of the link (PNG/SVG); links over 8,000 characters are refused. Opening one shows a read-only page with Save as PDF and "Make a copy to edit" (a new resume, never an overwrite). The engine's `share` / `share_link` makes the same links (`app/src/resume/share.js`).
- Cover letter per resume (Resume | Cover letter | Applications tabs at the top of the editor), in the resume's look; Print prints whichever document is showing.
- Applications: company, role, status, date, job-ad link, resume sent, notes, follow-up date, interviews (date and time, phone/video/onsite/other, notes) and contacts (name, role, email or link); filter by status or by "Follow up due" (a follow-up date on or before today, on an open application), sort by newest or by follow-up date.
- Spellcheck on prose fields only, auto-growing text areas, word counts for the summary (30–80) and letter body (200–400).
- In scope, with limits: hosted parts. The Cloudflare address serves the site, the `/mcp` endpoint (stores nothing) and live AI sessions (one copy, deleted after the session). Out of scope by principle: an AI model inside the app that we run or pay for, accounts, tracking, uploading a person's files, and paid plans. Reading an old PDF, Word or LinkedIn file happens on the device, and each part is confirmed before it reaches the page. DOCX and plain-text *export* are built in the browser.
- Tests (`vitest`) cover the behaviours above and must keep passing.
- The printed templates are in scope for redesign; new ones join templates.js and each mode's recommended list.

## Brand Commitments

- Name: "GleamCV" (the web app); the Claude plugin is "GleamCV for Claude". Renamed from "Custom Resume Generator" on 2026-12-06; the GitHub repository keeps its old name until the owner renames it. A source link to the GitHub repository on the landing page.
- No other binding brand assets. The old warm-paper editorial look (cream, serif display, ink-blue) remains an anti-reference *(from brief)*.
- The approved prototype is `designs/window-light/`. The older redesign experiments in `designs/` are frozen and are not the product. One address is home (gleamcv.pages.dev); the Worker's own earlier address only forwards to it, and the GitHub Pages address is switched off.

## Evidence on Hand

- Screenshots of the running app only. Seed content for demos: `designs/seed.json` (a sample "Jane Doe" resume).
- The product is an MVP with no users. Never invent user counts, testimonials, ratings, customer logos, or ATS pass-rate claims.

## Product Principles

1. The page is the truth: what the preview shows is what prints, page breaks included.
2. Audience first: the mode switch is a primary decision, not a buried setting.
3. Never lose work: autosave, undo on removal and on clear, confirmation on clear, mode switches that never delete.
4. Local and honest: no accounts, no tracking, no claims the product cannot back. Say plainly where a resume goes and for how long. No scores.

## Accessibility & Inclusion

Keyboard-complete editor (skip link, roving focus), 44px touch targets, visible focus in forced colours too, live regions for save status, page count and undo. Keyboard-initiated actions never animate. Under `prefers-reduced-motion` movement is removed but fades and colour changes stay, because they explain state, and the background is a still picture. Text is at least 4.5:1 against the brightest thing that can sit behind it. Right-to-left pages mirror.
