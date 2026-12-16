# Shortlist

*Get shortlisted.* A resume builder that runs in your browser ([nasif-naseef.github.io/shortlist-resume](https://nasif-naseef.github.io/shortlist-resume/)), a plugin for Claude ("Shortlist for Claude") and other agents, and a command line and MCP server ([`shortlist-resume` on npm](https://www.npmjs.com/package/shortlist-resume)).

## Install the Claude plugin

In Claude Code (2.1.275 or later):

```
/plugin install shortlist --marketplace nasif-naseef/shortlist-resume
```

Or in two steps: `/plugin marketplace add nasif-naseef/shortlist-resume`, then `/plugin install shortlist@shortlist`. The plugin is at an early stage (see `docs/plans/2026-12-07-plugin-brainstorm.md`).

## Claude Desktop

Download `shortlist-resume.mcpb` from the [latest release](https://github.com/nasif-naseef/shortlist-resume/releases/latest) and open it (or drag it into Settings > Extensions). Pick the folder for your resumes when it asks. Printing PDFs needs Google Chrome or Chromium on the computer.

## Other agents

The same skills and tools work in other agent CLIs, with whatever model you run there.

- **Codex:** `codex plugin marketplace add nasif-naseef/shortlist-resume`, then `codex plugin add shortlist@shortlist`.
- **Gemini CLI:** `gemini extensions install https://github.com/nasif-naseef/shortlist-resume`. If it stops with "Unsupported file extension for extraction", clone the repository and run `gemini extensions link <the cloned folder>` instead (tried with Gemini CLI 0.72.1).
- **Any agent that reads skills** (Cursor, Copilot, OpenCode and others): `npx skills add nasif-naseef/shortlist-resume`, plus the MCP server (`npx -y shortlist-resume mcp`) in the agent's MCP settings.
- **No agent:** use the web app, or the command line: `npx shortlist-resume --help` ([engine/README.md](engine/README.md)).

Run `npx shortlist-resume doctor` to check that your machine can print.

The first `npx` run downloads about 100 MB (159 MB on disk) and can take 20 seconds or more; Claude Code may show "Failed to connect" while it does. Run `npx -y shortlist-resume doctor` once first, or start Claude Code with a longer wait, for example `MCP_TIMEOUT=60000 claude`. After that it starts in about a quarter of a second. The `.mcpb` for Claude Desktop includes everything, so it needs no download when it starts.

## The web app

Build a resume in the browser, pick a theme and font, and print it (or save it as PDF).
Everything you type is saved in your browser's localStorage. Nothing is sent anywhere, and there is no account.

- **Three audience modes** (student, professional, developer), each with its own layout and section order; switching never deletes anything.
- **Several resumes**, with undo after a delete, and a cover letter for each.
- **Review an agent's changes:** when an agent edits a resume and opens it in the editor, each change since the previous version is listed and highlighted, with Keep or Undo for each change, or for all.
- **A4 or US Letter**, per resume: the preview, page count and PDF all follow it.
- **Page language** for the printed headings: English, German, French, Spanish, Portuguese, Dutch, Italian, and right to left in Arabic, Hebrew and Persian (the page mirrors; Tajawal, Beiruti and Noto Sans Hebrew are bundled, SIL OFL 1.1).
- **Look:** font, size, spacing, margins and colours, with a warning when a custom colour is weak on white.
- **Applications tracker**, with interviews, contacts, a follow-up date that flags when it is due, a job-ad keyword match, a JSON file and a spreadsheet (CSV) export.
- **No lock-in:** save a backup file, import and export [JSON Resume](https://jsonresume.org), or open a backup from the command line.
- **A PDF that opens again:** PDFs printed by the `shortlist-resume` engine carry the resume itself as an attachment, so Open file turns one back into the editable resume (`--no-source` leaves it out). Browser prints can't carry it: keep your backup file for those.
- **Share by link, still no server:** the resume is packed into the link after `#`, which browsers never send to a server. The link opens a read-only page with Print and "Make a copy to edit", and comes with a QR code. Anyone with the link can read the resume; the photo is left out unless you add it.
- **Word and plain text:** "Save as Word" (one column, real headings and bullet lists) and "Copy as plain text" / "Save as text" for application forms that won't take a PDF. Both follow the page language, the section order and hidden sections.
- **ATS-safe by construction:** real text, real bullet characters and a sensible reading order. The preview is the PDF.

## Setup

Requires Node.js 18 or newer.

```sh
cd shortlist-resume
npm install
npm run dev        # start the dev server at http://localhost:5173
```

## Scripts

| Command           | What it does                                  |
| ----------------- | --------------------------------------------- |
| `npm run dev`     | Start the Vite dev server (`npm start` works too) |
| `npm test`        | Run the test suite once (Vitest)              |
| `npm run build`   | Production build into `build/`                |
| `npm run preview` | Serve the production build locally            |
| `npm run deploy`  | Build and publish `build/` to GitHub Pages    |

## Stack

React 19, Vite, react-to-print, Vitest + Testing Library. The engine (`engine/`) adds Playwright and pdf.js.
