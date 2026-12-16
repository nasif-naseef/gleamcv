# Window light: the redesign, 108 new templates and a safer engine

Status: approved by the owner on 2026-12-16 after eleven rounds of questions. Branch `redesign/window-light`. Reference: `designs/window-light/` (the clickable prototype and its pictures). The owner asked for it to be published without a further yes once every check below passes.

## Goal

A nervous first-timer opens Shortlist, answers one question, writes one section at a time beside their real page, and saves a PDF they are proud of. The same rebuild serves returning people, developers with an AI, and the owner's own job search. It stays free: no accounts, no tracking, no paid plan, no server copy of a resume except during a live AI session.

## Decisions most likely to change the work

| Decision | Why | What it rules out |
| --- | --- | --- |
| One look for everyone; "What is this resume for?" is asked once | Three looks made the tool busy and cold | `data-mode` theming, the mode switch in the top bar |
| One background: sun through a window, leaves moving, tinted by the resume's colour | Owner's pick of four; nobody can switch it | A background setting |
| Glass only on panels that float; flat cards are solid | Contrast and cost measured on an Intel laptop | Glass cards on the landing page |
| 108 new templates: 36 safe, 36 middle, 36 daring | Owner's number | Today's 12 layouts and 96 variations in the gallery; they still open and print exactly as before |
| The Cloudflare address is the only home; GitHub Pages forwards | Returning people must land in their own editor | Two copies of the landing page |
| Old PDF, Word and LinkedIn files are read on the device, then confirmed part by part | Most people already have a resume | Uploading a file, or a model reading it |
| A final check with no score | Principle 4: no claim we cannot back | Pass rates, percentages, "beats ATS" |

## What stays

`app/src/resume/` (data shape, storage, print measuring, share links, Word, text and JSON Resume, live sessions) stays the core. Saved resumes, share links, backups, the CLI and every MCP tool keep working. `resume.mode` stays in the data and still sets order, hints and the suggested template.

## Design contract

- Type: Mona Sans (OFL, self-hosted, variable width and weight). Headings 108% wide, weight 560, tracking -0.028em. Text 15.5px or larger in panels, 16px in phone inputs.
- Colour: everything in the app derives from `--h` and `--c` (the resume's colour). Neutral ink, one accent. Dark and light follow the device; the landing page opens dark. Text at least 4.5:1 against the brightest thing that can sit behind it, 3:1 for control edges.
- Glass: one recipe. 74% solid in light, 80% in dark, blur 16px, hairline edge lit from one side, no inner glow, no coloured shadow. Bent-light edges on small bars only, never on the editing panel. Solid when the device asks for less transparency or more contrast, or cannot blur.
- Motion: springs that can be interrupted; enter 460 ms or less. The background runs at 30 frames a second, half speed in the editor, holds still while typing, stops in a hidden tab, and is a still picture with reduced motion or on a machine that cannot keep up. A colour change spreads from where it was clicked.
- Touch targets 44px or more. Focus always visible. Every control reachable by keyboard, in forced colours too.
- Copy: plain words, a question where a question helps, never a blank label. No em dashes, no "ATS score".
- Never: stock glass cards with white inner highlights, gradients as decoration, pills everywhere, numbered eyebrows, emoji.

## The editor

Left panel, page on the right, a bar of sections at the bottom, two small bars at the top. Everything opens in the left panel; nothing covers the page. On a phone the panel is a sheet with three heights and the section bar sits inside it.

| Screen | Does |
| --- | --- |
| Start | First visit only. "What is this resume for?": first job, next job, tech job, or bring in an old resume. Hovering a choice shows its template. The top bar shows only light or dark. |
| Sections | About you, Experience, Skills, Education, More. One at a time, free to jump. Each starts with a question. "Ask your AI about this" copies a ready prompt beside the hard ones. Adding, reordering, hiding and custom sections live in More. |
| Faint example | Until a part has the person's own words, the page shows sample text in grey. It is never saved, printed, exported or sent to an AI. |
| Look | Templates drawn with the person's own resume, filtered by safe, middle, daring and by use. 6 colours, 3 font pairings, 3 spacings, paper, photo, page language. "Surprise me" keeps today's dealt ideas. |
| Too long | "Two lines over. Fit to one page?" One tap, can be undone, never below 9.5pt text. |
| Check | Opens from Save as PDF. Real faults first, then gentle wording hints, then what is fine. Saving is never blocked. |
| Saved | What next: letter, job list, backup, share link. |
| Import | Reads the file on the device; each part is confirmed or corrected before it reaches the page. |
| Connect AI | Address, three steps, what is stored and for how long. Changes are reviewed one by one, as today. |
| Letter, Jobs, Resumes menu, Share | Today's features in the new panel. |

Safety: an older tab that meets a newer copy stops saving and asks. The browser is asked to keep the data. A quiet line says when the last backup was made. On Chrome and Edge a resume can save itself to a file the person picks.

## Templates

A template is a hand-picked set of print-tested parts plus its own finishing CSS:

`{ id, name, tier, fits, head, body, section, entry, tags, bullet, pairs[3], colours[6], css? }`

- Parts are CSS on the existing page markup, switched by `data-*` attributes on the page root, written with logical properties so right-to-left pages mirror.
- No two templates share the same head, body, section and entry parts. A picture comparison flags look-alikes.
- Daring ones say who they suit. Every template, daring too: text in reading order, real text (no pictures of text), 4.5:1, works with no photo, long names, one job, three pages, and Arabic.
- Old ids move to a legacy list: hidden from the gallery, opened and printed unchanged.

## Work packages

Each owns its files. Findings are numbered as in the audit of 2026-12-16, which stays out of this public repository until its fixes are live.

| # | Package | Owns | Includes |
| --- | --- | --- | --- |
| A | Foundation | `app/src/ui/` shell, tokens, background, panel, bars, fonts, logo files | One view state, keyboard and focus rules, phone sheet, storage safety |
| B | Template parts | `app/src/looks/`, page CSS, gallery data | Parts, legacy list, contact-sheet and print tests |
| C | Engine, MCP, hosted | `engine/`, `hosted/`, `plugin/` | engine-1 to 13, server-3 to 12, market-4, 5, 6, 10: writes only in the resume folder, versions on every write, tags and language in PDFs, shorter template list, 30-minute rule, headers, 404s |
| D | Writing screens | `app/src/ui/write/` | Start, sections, faint example, letter |
| E | Look and finish screens | `app/src/ui/finish/` | Look, check, saved, jobs, resumes menu, share, connect, review |
| F | Reading old resumes | `app/src/import/` | PDF, Word, LinkedIn, confirm steps, fixtures |
| G | 108 templates | `app/src/looks/{safe,middle,daring}/` | Three sets of 36 |
| H | Landing, privacy, shared page, README | `app/welcome/`, `README.md`, share image | About five parts, honest storage wording, forward from GitHub Pages, sitemap |
| I | Checks | `.github/`, test scripts | Fast gate, browser tests on the real build, size and speed budgets |

Order: A, B and C together; then D, E, F, G and H, at most four at a time; I throughout. Then one integration pass, an adversarial review, a screen-by-screen comparison with `designs/window-light/`, and release.

## Done means

1. Every screen matches its picture at 1440 and 390 wide, dark and light.
2. A resume from every earlier version opens, prints the same pages, and can switch to a new template and back.
3. All 108 templates pass the print test on A4 and Letter: one page, three pages, no photo, long name, Arabic.
4. Keyboard-only and screen-reader passes on Start, Sections, Look, Check and Save. axe finds nothing serious.
5. On Intel graphics the editor drops no more frames than the same page with a still background while typing.
6. First load no heavier than today plus the font. The background starts after the page is usable.
7. `npm test`, the engine, hosted and browser tests, and the build pass in CI.
8. PRODUCT.md, DESIGN.md, AGENTS.md, README and the privacy page say what is true.

## Release

Urgent fixes first, as their own release with npm 0.1.2. Then this, with npm 0.2.0. The deploy checks the live server and rolls back by itself if that fails. After release I open the live site in Chrome, save a PDF, open an old share link and an old saved resume, and run a live session.

## Risks

- Reading PDFs goes wrong on unusual layouts: so nothing reaches the page unconfirmed, and unread parts are named.
- 108 templates drift into look-alikes: the parts rule, picture comparison and a separate reviewer.
- The GitHub Pages forward strands saved resumes: keep the moving step from pull request 57 working first, then forward.
- The free plan's daily limits: cache the availability check and end abandoned sessions early.

## Decision log

The owner's answers, in order: goal is public tool, portfolio and own use, never paid · privacy firm · no budget · redesign everything, templates too · first-timer first · one section at a time, free to jump · one look, asked once · landing page for new people, editor for returning ones · bold and plain looks both rejected, glass chosen · window light, one background, no switch · landing dark, editor follows the device · more solid glass, and the glass rule followed · soft focus effect kept · lively landing, slow editor · urgent fixes first · two tabs: notice and ask · backups: reminder, keep-data request and file saving together · faint example · 36 safe, 36 middle, 36 daring · we pick the template, they can change it · offer to fit · PDF tags on · 30 minutes always · AI tools write only in the resume folder · 0.1.2 then 0.2.0 · quiet Connect AI button plus help where people get stuck · final check without a score · old resumes read on the device · Cloudflare is home · GitHub description, topics and README may change · menu label "Connect AI" · logo: the picked one · publish when tests pass.
