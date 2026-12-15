# Competitor scan: ideas worth adapting

A recurring loop: each round looks at open-source resume builders and public pages of hosted ones, filters ideas against the rules below, and builds the best one. The log records every idea, its source, keep or drop, and why.

## Filter rules

An idea is **kept** only if all of these hold:

1. **Local-first.** No server, account, sync, sharing link or AI call inside the web app. The plugin and engine may do more, since they run on the user's machine.
2. **The preview is the PDF.** No layout feature that the printed page can't match exactly, in all three modes.
3. **ATS-safe.** Nothing that hides text from the PDF's text layer, or breaks reading order.
4. **Plain and accessible.** Works with the keyboard, has labels, and adds no settings people must understand before they can start.
5. **Not done already, and not rejected already** in `docs/plans/` (check the decision logs first).
6. **Small enough to finish, test and print-check in one round.** Bigger ideas get split, or parked with a note.
7. **Ideas only.** Never copy code, wording, templates or visual design. OpenResume is AGPL-3.0; the others seen so far are MIT. We adapt ideas and write our own either way.

8. **Ask what each guard does with odd input** (empty, hostile, scanned, byte-order marked), and **who can reach what we serve or write** (a local port is reachable by any page the user opens; a file someone emails is input). Added after rounds 17–19 found three real faults this way.
9. **Read parsers and verifiers, not only builders.** A parser's general assumptions (a four-digit year, the name on line one, a bullet character) are requirements for our PDF; its quirks (US phone shapes) are not.
10. **Grep before claiming a gap or parking.** Two "gaps" (keep-together, PDF title) were already done.

Ranking among kept ideas: bringing data in and out (no lock-in, nothing retyped) first, then what protects work from loss, then quality of the printed page, then convenience.

## Round 1 (2026-12-07)

**Reach:** GitHub only. flowcv.com, jsonresume.org, enhancv.com and kickresume.com are outside this session's network allowlist, so there is nothing from hosted builders this round. FlowCV's public feature list from the earlier research is in `2026-12-07-flowcv-features.md`.

| Idea | Seen at | Decision | Why |
|---|---|---|---|
| Import JSON Resume files | [OpenResume #18](https://github.com/xitanggg/open-resume/issues/18) (top-voted request), [schema](https://github.com/jsonresume/resume-schema/blob/master/schema.json) | **Built** | The format many tools export, so no lock-in. Pure data mapping, no server. Before this, a JSON Resume file failed with "no resume content". |
| Export as JSON Resume | same | **Built** (round 2) | The other half of no lock-in. Needs care with what has no JSON Resume field (custom sections, theme). |
| Job-ad keyword match in the app | [Reactive Resume README](https://github.com/AmruthPillai/Reactive-Resume) | Kept, parked | Fits (client-side, no AI) and the engine already does it. In the app it needs a design pass (where the ad text lives: on the application?). |
| PDF title metadata, custom download name | [RenderCV v2.7](https://github.com/rendercv/rendercv/releases), [Reactive Resume v6.1.2](https://github.com/AmruthPillai/Reactive-Resume/releases) | Kept, check | The editor already sets the print document title from the name. Check what the engine's PDFs carry as their title. |
| Several roles under one employer | [RenderCV #254](https://github.com/rendercv/rendercv/issues/254), [#545](https://github.com/rendercv/rendercv/issues/545) | Kept, parked | Real need (promotions), but it touches the model, the editor and three print layouts. Too big for one round; split it first. |
| Archive or trash for resumes and applications | Reactive Resume v6.1.0–6.1.2, [#2288](https://github.com/AmruthPillai/Reactive-Resume/issues/2288) | Kept, low | Undo toasts (added today) cover mistakes. Archive is for long lists, which local users rarely have. |
| Sort entries by date | RenderCV v2.3, Reactive Resume v6.1.2 | Dropped | Dates are free text by design ("Summer 2022"). Sorting would guess wrong; the move buttons already reorder. |
| Optional headline under the name | RenderCV v2.4 | Dropped | Already there (`info.subtitle`). |
| Education grade and courses | RenderCV v2.3, JSON Resume schema | Dropped, for now | Fits the existing "achievements" field; the JSON Resume import writes them there. |
| Custom application stages | Reactive Resume v6.0.8 | Dropped, for now | The five fixed stages keep the filters simple; revisit if people ask. |
| Entry layout variants (one line, date column…) | Reactive Resume v6.0.8 | Dropped | Each variant must be print-checked in every mode; the three audience modes are the deliberate choice. |
| Manual page break | [RenderCV #190](https://github.com/rendercv/rendercv/issues/190) | Parked | Paper.jsx computes page breaks; a manual break must agree with the print engine. Needs its own investigation. |
| Right-to-left page languages | RenderCV v2.6–2.8 | Parked | Valuable, but a large layout job across three modes. |
| Europass layout | [Reactive Resume #2689](https://github.com/AmruthPillai/Reactive-Resume/issues/2689) | Dropped | A recreation of a specific external template. |
| Company logos on entries | Reactive Resume #3379 | Dropped | Images from other sites break local-first and add nothing for ATS. |
| Works offline | OpenResume README | Check | The app is static and local; a service worker would make it work offline. Check the cost next round. |

### Built: JSON Resume import

- **One converter, two doors.** `app/src/resume/jsonresume.js` turns a JSON Resume file into Shortlist's shape, then the normal normaliser runs. The editor's "Open file" and the engine (`validate`, `render`, `ats-check`, MCP tools, `open`) both use it, so the CLI and the app agree. A file with Shortlist's own keys (`info`, `experience`, `format`) is always read as Shortlist's, so detection can't misfire on a hand-edited file.
- **Keep every fact, print it somewhere sensible.** Fields with no direct match go into the nearest description instead of being dropped: a role's summary becomes its first bullet, a grade and courses go under education, a skill group stays one tag ("Data: SQL, Spark"), publications become a custom section, and an award's issuer and date go into its line. `validate` reports nothing dropped for a normal file.
- **Dates are written the way the editor writes them** ("2021-03-01" becomes "Mar 2021"), and a role with a start date and no end date is "Present", as JSON Resume defines it.
- **No pictures from other sites.** `basics.image` is kept only if it's an embedded `data:` image; a URL is dropped, because the app never loads images from elsewhere.
- **Import always creates a new resume**, named "<person> (imported)", the same rule as backups.
- **The import-resume skill** reads JSON Resume directly and skips its hand mapping. I didn't run the evals for this one-line skill change; the CLI path it relies on has tests.
- **Tests:** 5 unit tests for the converter, an app test opening a file through the switcher, and an engine test that `parseResumeText` converts and validates with no changes reported.

**Filter note after round 1:** rule 5 caught two ideas (headline, grade) that looked new but already fit existing fields. Keep checking the model before calling something missing.

## Round 2 (2026-12-07): JSON Resume export

Built straight after round 1, because import without export is half a way out of a tool.

- **Where:** the switcher's Backup group has "Save as JSON Resume" (a `.jsonresume.json` file), and the engine has `shortlist-resume export resume.json [--out file]`.
- **What's left out, and said so:** custom sections, the look (mode, theme) and the cover letter have no field in JSON Resume. The button's note and the CLI's message both say this, rather than pretending it's a full backup. "Save file" stays the lossless backup.
- **Dates go to ISO where they can** ("Mar 2021" becomes "2021-03"), because tools that read JSON Resume expect it; free text ("Summer 2022") stays as written. "Present" becomes a missing end date, which is how the format says it.
- **Bullets** become `highlights`, one per line, with list markers removed.
- **Round trip tested:** export, then import, keeps names, roles, companies, dates, bullets, skills, languages and project stacks.
- **Bug caught by the tests:** my first `clean` helper dropped nested objects as "empty text", so `basics` vanished. The export test caught it before the app test did.

**Loop pacing:** the user asked for rounds without the 30-minute wait, so the next rounds run back to back.

## Round 3 (2026-12-07): PDF title

- **Checked first:** the editor titles its prints with the person's name ("Jane Doe", "Jane Doe – cover letter"), but PDFs printed by the engine carried the title "Shortlist". Viewers and recruiters' tools show that title, so a PDF from the plugin looked unfinished next to one from the editor.
- **Built:** the engine sets the page title before printing, with the editor's own wording. A test reads the title back out of the PDF in all three modes.
- **Not built, from the same sources:** a custom download file name. The editor's file name already follows the title, and the CLI takes `--out`, so there's nothing missing.
- **Works offline (OpenResume):** parked. The app is static and local, but a service worker adds a cache that can serve a stale build after a release. That risk needs a versioning plan first.

## Round 4 (2026-12-07): links the PDF text doesn't carry

**New sources (GitHub only; no issue or release data was reachable, so these are READMEs and docs):** [CVAurum](https://github.com/akhil-dara/CVAurum) (AGPL-3.0), [Lanjut](https://github.com/rimzzlabs/lanjut) (AGPL-3.0), [YAMLResume](https://github.com/yamlresume/yamlresume) (MIT), [Resumx](https://github.com/resumx/resumx) (Apache-2.0), [Oh My CV](https://github.com/Renovamen/oh-my-cv) (GPL-3.0, last commit 2024: ideas only). AGPL and GPL code is never to be read for implementation, only for what it offers.

| Idea | Seen at | Decision | Why |
|---|---|---|---|
| Warn when a link's label hides its address | Lanjut README ("Contact labels") | **Built** | Checked our own PDFs first: a project's or certificate's link prints as an icon only, so the address isn't in the text layer. A real gap, not a copied feature. |
| Per-ATS parse simulation (Workday, Taleo…) | CVAurum README | Dropped | Vendor-specific scores can't be verified here, and PRODUCT.md forbids ATS pass-rate claims. The existing check stays a plain "does the text survive" test. |
| Job-ad keyword match in the app | CVAurum, Reactive Resume | Kept, parked (second source now) | Still the best bigger idea; needs a place for the ad text (the application record). |
| Fit to N pages, with a readout of what changed | CVAurum "Magic fit", [Resumx guide](https://github.com/resumx/resumx/blob/main/docs/guide/fit-to-page.md) | Kept, next | The resume-pdf skill does this by hand with page options. A `fit` command in the engine would try spacing, then margins, then text size, checked against the real page count, and say what it changed. |
| Tag bullets by audience, filter on export | Resumx [tags guide](https://github.com/resumx/resumx/blob/main/docs/guide/tags.md) | Parked | A model change plus UI; the tailor skill already makes per-job copies. Revisit if copies prove hard to keep in sync. |
| Newer-wins backup merge | Lanjut | Dropped | Import always creates a new resume by contract. |
| Code view with error gating | Lanjut | Dropped | The CLI and agents already edit files; the editor's forms are the point of the app. |
| WCAG contrast checker for custom colours | CVAurum | Kept, small | Palettes are fixed to pass AA; custom colours are free-form. Check next. |
| PDF/UA tagging | CVAurum | Dropped | Chromium's print tagging isn't ours to control. |

**Built:** the ATS check has a `links` warning. It lists links whose address isn't in the PDF text (project and certificate links, and `[text](url)` links whose text isn't the address), with a fix that doesn't invent addresses. It's a warning, not a failure: the click still works in the PDF. The resume-pdf skill says to ask the user before writing an address into the text.

**Filter note:** a source's licence matters. AGPL/GPL projects (CVAurum, Lanjut, Oh My CV, OpenResume) are read for what they do, never for how; the rules at the top already say "ideas only", and this makes the reason explicit.

## Round 5 (2026-12-07): fit to a page target

**Idea:** "magic fit" in CVAurum and the fit-to-page guide in Resumx (both seen in round 4): shrink the page until it reaches a page target, and say what changed. The resume-pdf skill did this by hand, one option at a time; now it's a command.

**Built:** `shortlist-resume fit <file> [--pages N] [--out file]` and the `fit_to_pages` MCP tool.

- **Order, from the skill:** line spacing, then side margins, then text size, one notch at a time (relaxed → normal → compact; wide → normal → narrow; large → medium → small), counting pages with the editor's own preview after each notch. It stops at the first fit, so a resume that needs only compact spacing keeps its normal margins and size.
- **Never the words.** It changes page options and nothing else. A test checks the written file's content is identical.
- **If the floor doesn't fit, nothing changes** (`fits: false`, exit code 1). A page squeezed to its tightest and still too long is worse to read than a roomy one, and the next step is a content decision for the user. I did consider applying the tightest settings anyway, to get "closest"; the report says how far it got (`pages`), which is enough.
- **Default target is the mode's norm** (students one page, others two), the same norm the ATS check uses. `--pages 1` overrides it.
- **Read-only unless asked.** Without `--out` it reports what it would change; the skill shows the user, then writes. `--out` edits only `theme` inside the file's own JSON, so a backup stays a backup. A JSON Resume file is refused with a reason: it has nowhere to keep page options.
- **The real check:** a 3-page resume (the professional example with 8 more roles) fits 2 pages with compact spacing alone, and the printed PDF agrees (2 pages, preview and PDF match). Fake page counts test the notch order, stopping early and the floor.
- **Skill and eval:** resume-pdf step 3 now runs `fit_to_pages` first. The eval `pdf-fit-one-page` still scores 1.00 with the plugin against 0.50 without (the same as before). A mock for the tool was added to the eval mocks.

**Not done from this idea:** a "fit" button in the editor. The editor already shows the page count live and has the three options in one panel; a button would be a fourth way to do the same thing. Revisit if people ask.

## Round 6 (2026-12-07): contrast of custom colours

**Idea:** a WCAG contrast check that suggests the nearest passing colour (CVAurum's contrast checker, seen in round 4). Our palettes were built to pass, but the two colour pickers and any resume file take free-form colours, which nothing checked.

**Built:**
- **`app/src/resume/contrast.js`**, pure functions with unit tests: reads hex and `rgb()` colours, measures the contrast against the white page with the WCAG formula (checked against the reference values 21:1 for black and the well-known 4.54:1 for `#767676`), and proposes a darker version that keeps the hue, by mixing toward black in 4% steps.
- **What each colour must reach, by what it does on the page:** the primary colours the name and headings, which are text: 4.5:1. The accent colours rules, bullets and link underlines: 3:1, the same bar the built-in palettes were held to (see the note above `DEFAULT_PALETTE`). Colours it can't read (names, `hsl()`) aren't judged: no guess is better than a wrong warning.
- **In the editor:** under the custom colour pickers, a plain sentence with the ratio and a "Darken it" button, one per weak colour. It doesn't stop anyone from using a pale colour; it says what the cost is.
- **In the engine:** `ats-check` has a `contrast` warning with the same numbers and the fix colours, so an agent that sets colours in a file hears about it. The three examples and all nine palettes stay quiet.

**Found on the way, and fixed:** at 390px the Theme panel opened 56px off the left edge, with or without this change. It lined up its right edge with the Theme button, which on a phone is nowhere near the right edge, so a 344px panel started at x = -56 and its palette swatches were cut off. `panelRight` now keeps it 8px inside the window; checked at 1440, 768, 390 and 320px. Lesson for the filter: the 390px check in AGENTS.md catches things that tests in jsdom can't, since jsdom has no layout. New UI gets looked at in a real browser at both widths.

**Dropped from the same source:** PDF/UA tagging (Chromium's print tagging isn't ours to control), and per-ATS vendor scores (see round 4).

## Round 7 (2026-12-07): the job ad's words against the resume, in the app

**Idea:** match a pasted job ad against the resume and list what's matched and missing (Reactive Resume's keyword matching, CVAurum's "live job-description tailoring": both seen earlier; both parked until the ad had a home). The engine already had `ats-check --keywords`; the app had nothing.

**Where it lives:** on the application card, under "Ad text" (collapsed). An ad belongs to an application, not to a resume: one resume goes to many ads. The text is a new optional `ad` field on the application, so it's saved in `jobs:v1` like the other fields and travels in `applications.json`. Older files without it still load (a test), and the key didn't change.

**How it picks terms, with no model:**
- **Names:** acronyms (AWS), words with inner capitals, digits or dots (TypeScript, S3, Node.js, C++), and capitalised words in the middle of a sentence (Kafka, Spark).
- **Not a name if it's also written in lowercase** elsewhere in the ad: in "Senior Data Engineer ... data quality", "Data" is a plain word, not a product.
- **Repeated plain words** (three or more times, four or more letters, not filler), lowercase, capped at 12; names capped at 24.
- **Matching is whole words,** so "Java" doesn't match "Javascript", and "C#" is its own term.
- **Known limits, written in the UI and in the tests:** it matches words, not meaning ("led" isn't "managed", "Postgres" isn't "PostgreSQL"), and a tool written only in lowercase (dbt, npm) can't be told from an ordinary word.

**The wording is part of the design.** "Not in your resume" carries one line: add a term only if it's true for you, in your own words. A keyword list invites stuffing, and ATS stuffing is what recruiters notice first; the product's job is to show where to look, not to tell people to claim skills.

**Which resume:** the one chosen under "Resume sent", else the open one. If "Resume sent" names a file the editor doesn't know (it came from the plugin), it asks to pick one rather than guessing.

**Checked in a real browser at 1440 and 390 px:** no overflow; the count, the two chip lists and the caution read clearly. The track-applications skill documents the optional `ad` field.

**Not done:** the same match in the engine for a file (`ats-check --keywords` takes a list the agent writes). A shared extractor would be easy now that it's a pure module, but the agent already reads the ad better than a regex does. Revisit if people paste ads into the CLI directly.

## Round 8 (2026-12-07): Italian, and what the scan turned up

**Scan (GitHub clones, no issue data):** Reactive Resume v6.1.x and RenderCV had new work; Resumx and JSON Resume had almost nothing recent; YAMLResume's recent work is AI import and conversion (out of scope) plus an Italian locale. RenderCV 2.8 also added Vietnamese, Hungarian, Dutch and Norwegian, and right-to-left languages.

| Idea | Seen at | Decision | Why |
|---|---|---|---|
| Italian as a page language | YAMLResume (Italian locale), RenderCV locales | **Built** | The language table is data, so it's a small, safe addition, and Italy is a large market for printed CVs. |
| Several roles under one employer: print the company once | Reactive Resume `packages/schema/src/resume/data.ts` (`roles[]`), RenderCV issues #254/#545 | Dropped (the cheap version) | Leaving the company off the later roles puts an empty company in the PDF text, and many parsers don't inherit it from the line above. Repeating the company is what parsers read best, and that's what we do. The proper model (company → roles) is a bigger parked item. |
| Document-wide date format (short, long, numeric, ISO) | Reactive Resume `dateFormat` | Dropped | Decided in the first plan: dates are free text ("Summer 2022"), so reformatting would guess. |
| "Expected May 2027" for a degree in progress | Reactive Resume `expected` | Dropped | The end date is free text; typing "Expected May 2027" already works. |
| Start a section on a new page / keep sections together | Reactive Resume (`startOnNewPage`, `keepTogether`), RenderCV `allow_page_break` | Parked | Small booleans, but they interact with the preview's own pagination; needs a printed-PDF check in all three modes on its own. |
| Sort entries by date | Reactive Resume #3981, RenderCV v2.3 | Dropped (again) | Free-text dates; the move buttons exist. |
| Archive resumes and applications | Reactive Resume #4014 | Parked | Delete now has undo, which covers the mistake case. |
| Hide icons / link underlines toggles | Reactive Resume `hideIcons`, `hideLinkUnderline` | Parked | Option sprawl with little to gain; icons are decorative SVG and don't reach the text layer. |
| More page languages (Vietnamese, Hungarian, Norwegian…); right-to-left | RenderCV 2.6–2.8 | Parked | Each needs a native check of the headings; RTL needs a layout pass in three modes. Add one at a time when it can be checked. |
| Tag bullets by audience | Resumx `docs/guide/tags.md` | Parked | Model change; the tailor skill makes per-job copies for now. |

**Built: Italian ("it").** Headings, "Present" (oggi), "Built with" (Realizzato con), "Issued by" (Rilasciato da), the cover letter's greeting and closing, and the five suggested language levels (Madrelingua, Fluente, Professionale, Intermedio, Base). Added to `LANGUAGES` and the model's allowed list, which a test keeps in step. Printed the three examples in Italian with Large text and Wide margins: headings render, the ATS check reads them (it finds the headings in the PDF text), and `compare` matches the PDF with its file in both directions. The translate-resume skill and the format guide name Italian.

**Caveat for the owner:** the Italian strings are mine, and a native speaker should glance at them (especially "Referenze" versus "Referenti", and "oggi" versus "in corso") before the next release.

**Filter note:** a scan finds many "new" features that are really other tools' answers to problems we solved differently (date formats, sorting). Rule 5 (check the decision logs first) did most of the work again; I added "dropped for a reason" to the table so a later round doesn't reconsider them from scratch.

## Round 9: accessibility sweep

Ran axe-core (wcag2a, wcag2aa, wcag21aa, best-practice) on the built app in headless Chromium: 1440 and 390 px, all three modes, the resume view, the Theme and Arrange popovers, the cover letter and the applications view (12 runs per width). Axe is not an app dependency; the script lives outside the repo.

| Finding | Verdict |
|---|---|
| `scrollable-region-focusable` (serious): the preview pane scrolls but a keyboard user can't focus it, so a long resume can't be scrolled without a mouse | Fixed: the pane is a labelled region with `tabindex="0"`; a test pins it. |
| Everything else (names, roles, contrast, landmarks, popover contents) | No violations at either width. |
| Skip link, decorative icons hidden from the accessibility tree (what Reactive Resume and RenderCV fixed this year) | Already done here (`.skip-link`, `aria-hidden` icons). |

**Limits of the check:** axe finds about a third of real problems. It can't judge focus order, a sensible reading order or whether the labels make sense. Those were checked by hand in earlier rounds (critique pass in step 12). Re-run the sweep after any big UI change.

**Filter note:** an automated sweep is cheap and finds the things competitors list as "accessibility fixes"; run it each time the editor changes shape instead of waiting for a dedicated round.

## Round 10: keep-together (already done) and `match` in the CLI

| Idea | Verdict |
|---|---|
| Keep an entry or bullet whole across a page break, and a heading with its first entry (Reactive Resume `keepTogether`, RenderCV `allow_page_break`) | Already done, and the earlier "parked" note was stale: `resumestyling.css` sets `break-inside: avoid` on entries, bullets and the header and `break-after: avoid` on headings, for print and for the pagination measurer. Only a user-facing toggle is missing, and long entries are better split than pushed whole, so no toggle. |
| Keyword match from the command line | Built: `shortlist-resume match resume.json ad.txt` uses the app's own `adTerms`/`matchTerms` (exported through `model-entry.js`, so there is one definition), prints what the resume has and lacks, `--json` for agents. Always exits 0: a missing term is advice, not an error. Test in `cli.test.js`. |

**Filter note:** before parking an idea, grep the CSS and model for it. Two "parked" items (keep-together, and part of hide-icons) turned out to be done or pointless.

## Round 11: `match_job_ad` for agents

Exposed the keyword match as an MCP tool (the engine now has 11), sharing one `engine/lib/match.js` with the CLI so the editor, CLI and MCP agree. The tailor-resume skill checks what the copy still lacks after the ATS check, and says to add a term only where it's true. Mock regenerated; skills re-synced. No fresh GitHub scan this round: finishing the previous round's feature came first, and the scan doc's remaining parked items all need a native check or a bigger model change.

## Round 12: Reactive Resume v6.1.x changelog

Read from a shallow clone (`docs/changelog/index.mdx`, v6.1.0 to v6.1.2).

| Idea | Source | Verdict |
|---|---|---|
| Applications as a spreadsheet (they import CSV) | Reactive Resume v6.1.1 "CSV import" | **Built, export half:** "Save as spreadsheet (CSV)" on the Applications view. Local-first people live in spreadsheets; a plain file needs no server. Cells starting with `= + - @` get an apostrophe so opening the file can't run a formula. The job ad's text stays out. CSV *import* is dropped: stage-name mapping is the hard part and `applications.json` already round-trips. |
| Archive documents instead of deleting | v6.1.2 | Still parked: delete has undo. |
| Keep the original posting (PDF attachment) | v6.1.2 | Dropped: files don't fit localStorage; the pasted ad text covers it. |
| Armenian, Georgian font fallbacks | v6.1.1–2 | Parked with the other languages (native check, font coverage). |
| Date sorting for Publications | v6.1.2 | Dropped again (free-text dates). |
| Side panel resizable | v6.1.2 | Dropped: the editor/preview split is fixed on purpose. |
| Account, AI assistant, server rendering, public share pages, custom CSS for the web page | v6.1.x | Out of scope (PRODUCT.md: no server, account or AI in the app). |

**Filter note:** most of a hosted builder's changelog is account, AI or server work and is rejected by rule 1; read the "Resume builder" and "Applications" sections only.

## Round 13: RenderCV 2.7–2.8 and its ATS report

Read from a shallow clone (`docs/changelog.md`, `docs/ats_compatibility.md`).

| Idea | Source | Verdict |
|---|---|---|
| Test that accented and non-Latin text survives into the PDF's text layer (their "diacritics" ATS case, 5 themes) | RenderCV `ats_compatibility.md` | **Built as a test:** `engine/test/render.test.js` prints a resume with accented names (Álvaro García-López, Łukasz Wójcik, Søren Ångström, Çağlar Şahin…) in all three layouts and checks the extracted text has them whole and no replacement characters. It passed first time (no bug found); it stops a font or CSS change from breaking it. |
| Title the PDF with the person's name (`settings.pdf_title`) | v2.7 | Already done (react-to-print `documentTitle` in the editor, `document.title` in the engine). |
| Drop connector words when a field is empty ("in Mechanical Engineering") | v2.8 | Not needed: our entries print each field on its own line, with no connectors. |
| Bold chosen keywords automatically (`bold_keywords`) | v2.7 | Dropped: `**bold**` already exists, and auto-bolding the ad's words is keyword stuffing the tailor skill tells agents not to do. |
| RTL languages; Vietnamese, Hungarian, Norwegian locales | v2.7–2.8 | Parked (native check; RTL needs a layout pass). |
| `--output-folder`, watch mode, more themes, centered section titles | v2.7–2.8 | Dropped: `--out` covers files; the app has no theme gallery by design. |
| Their test of three commercial parsers via a paid API | ats report | Dropped: needs a server and paid keys; the engine's own text-layer checks stand in. |

**Filter note:** RenderCV's test *methods* are better material than its features. Ask "what do they verify that we don't?" as well as "what do they offer?".

## Round 14: OpenResume's parser (AGPL: read for ideas only)

Read `src/app/lib/parse-resume-from-pdf/` and the parser article from a shallow clone. Its parser is heuristic and leans on the bullet character `•` to split a description into bullets and to tell a wrapped line from a new one.

| Idea / finding | Verdict |
|---|---|
| **Our PDFs have no bullet characters in the text layer.** The bullets are drawn shapes (a deliberate choice, see the CSS comment on `li::before`), so a bullet that wraps reads as two lines with nothing marking where one bullet ends. Parsers that expect `•` (OpenResume's, and many commercial ones) can't split them. | **Fixed.** Each bullet now starts with a real "•" that is invisible (transparent, zero width, `aria-hidden`), placed in flow so it's first in the text order. Printed the three examples before and after at 60 dpi: pixel-identical, so the preview, page count and look are unchanged. Extracted text now reads `•Own invoicing…`. Engine tests print all three layouts and check it; `ats-check` and `compare` still pass. |
| An invisible glyph with `overflow: hidden` | Tried first: Chrome drops clipped text from the PDF. The glyph must be unclipped, zero-width and transparent. |
| A space after the bullet | Not possible: zero-width text loses its trailing space in extraction. `•Text` is read fine by parsers that look for the character. |
| Section titles detected by capitals or bold | Already how ours print (headings are real text in the language's words; `ats-check` verifies them). |
| Parse our own PDF and show the result (their "resume parser" page) | Already covered: `shortlist-resume text` and `ats-check`. |

**Filter note:** reading a *parser's* source is a better ATS test than reading builders'. A parser's assumptions (bullet character, heading words, date shapes) are what the PDF has to satisfy. Next: check date shapes ("Apr 2022 – Present") the same way.

## Round 15: date shapes

OpenResume's date finder (`common-features.ts`) looks for a four-digit year (19xx/20xx), English month names (full or first four letters), seasons, and the word "Present". Ours prints "Mar 2022 – Present" (en dash, English month abbreviations; "Present" and months follow the page language, on purpose).

| Finding | Verdict |
|---|---|
| Dates are free text, so "03/22", "'22" or "Summer" alone have no year a parser can use | **Built:** `ats-check` warns (`dates`) with the offending values and the fix ("Mar 2022", "Summer 2022", "2022"). The translated end-of-role word is not flagged. Test in `ats-check.test.js`; all three examples stay clean. |
| En dash instead of hyphen between dates | Not changed: parsers that handle ranges at all accept both, and the text layer already carries the en dash (same as RenderCV's output). |
| Translated "Present", month names | Kept: the page language is a user choice; the check doesn't flag a translated end word. |
| Seasons | Fine: with a year ("Summer 2022") they pass; without one they warn. |

**Filter note:** the check follows the parser's assumption (a year), not a style opinion about how dates should look.

## Round 16: header and contact block

OpenResume's profile extraction (`extract-profile.ts`) scores lines: the name is the first line made of letters, spaces and periods (bold and all caps score higher); an email is `x@y.z`; a phone is ten digits in groups; a location is "City, ST"; a URL is `x.y/z`; a line with four or more words is the summary.

| Finding | Verdict |
|---|---|
| The name must come first in the text layer | Checked by printing every example in every mode (9 PDFs): the name is always line 1, then the title, then the summary. **Built:** `ats-check` warns (`name-first`) if anything prints above the name, so a future layout change or a stray header can't slip by. Silent when fine, so existing result counts don't change. Test added. |
| Their phone/location patterns are US-shaped (ten digits, "City, ST") | Dropped: a limit of their parser, not a rule for ours. International numbers ("+44 20 7946 0000") are printed as typed, and the `contact` check already confirms each is readable. |
| Name regex excludes hyphens, apostrophes and accents | Dropped, same reason; the round 13 diacritics test covers that our text layer keeps them whole. |
| Summary as the first line with four or more words | Already so in all modes. |

**Filter note:** a competitor parser's quirks are not requirements. Take the assumption that is general (the name comes first) and leave the one that is only that parser's (US phone shape).

## Round 17: the import side

Read Reactive Resume's importing guide (`docs/guides/importing-resumes.mdx`) and OpenResume's PDF import for failure modes.

| Finding | Verdict |
|---|---|
| **A PDF with no text layer (a scan) made `compare` pass:** an empty source has no lines to lose, so "covers every line" came back true. | **Fixed (a real bug).** `extractText` now reports `empty` and a warning; `compare` refuses such a PDF with the reason; the `text` command prints the warning and exits 1; the MCP `pdf_text` result carries the `warning`. Test prints a blank PDF to cover it. The import-resume skill says what the warning means. |
| LinkedIn data export (zip of CSVs), JSON Resume, Word | Already in the import-resume skill (file names listed; JSON Resume read directly; Word via the agent's own tools). No app-side importer: an agent maps the CSVs, and `compare` proves it. |
| AI-read PDF import (their optional provider) | Out of scope for the app; the plugin's agent is the reader. |
| Per-page repeated headers/footers and multi-column PDFs | Parked: needs real-world sample PDFs to tune; `compare` already shows lost lines, and extra footer lines are only noise on the source side. |

**Filter note:** reading an importer's failure modes found a bug in our own verifier. Ask of every guard: "what does it say when its input is empty?"

## Round 18: hostile and odd import files

Fed `parseBackup` (backup, JSON Resume and bare resume), `parseApplications` and the engine's `parseResumeText` odd input from a scratch script: `__proto__` and `constructor` keys, a skills list nested 5,000 levels, 20,000 entries and 50,000 skills (46 ms), a 5 MB name, a 6 MB photo, wrong top-level types, a byte-order mark, and `javascript:`, `data:` and `java<newline>script:` links.

| Finding | Verdict |
|---|---|
| **`javascript:` links in a loaded resume became clickable.** The preview's contact links (GitHub, LinkedIn, portfolio) and an entry's link icon used `normalizeUrl`, which passes any `scheme:` through. Importing a file someone sent, then clicking its GitHub link, would run their script on the app's origin (where all resumes live in localStorage). The inline `[text](url)` links and the application's job-ad link already used the safe check. | **Fixed (a real vulnerability).** Contact and entry links now use `safeHref` (http, https, mailto and tel only), and an unsafe link renders as plain text. `normalizeUrl` also strips control characters, which browsers ignore inside a URL (`java\nscript:`). App test loads such a resume and checks no unsafe `href` is in the preview. |
| A byte-order mark (Notepad, PowerShell) made a valid file "isn't valid JSON" | **Fixed** in the app's backup and applications imports and in the engine. Tests for each. |
| `__proto__` / `constructor.prototype` keys | Safe already (the normalizers copy known keys only); a test now pins it. |
| Deep nesting, thousands of entries, huge strings | Fine: the first "stack overflow" was my test's own `JSON.stringify`; the importers are linear and finish in tens of milliseconds. A test pins the deep case. |
| Photo field with a non-image URL | Left: `<img src="javascript:…">` doesn't run in current browsers, and the photo is printed, not linked. |
| UTF-16 files | Not handled: the browser reads the file as text and Node's `readFile("utf8")` would garble it; rare, and the error message is clear. |

**Filter note:** imports are an attack surface even in a local-only app, because a resume file is something people email to each other. Every field that becomes a link, image or style should pass the same safe check.

## Round 19: the engine's attack surface from emailed files

`shortlist-resume open <file>` serves the app on 127.0.0.1 with the file's text in the page; the MCP server and CLI write files named by their arguments (an agent may be reading a file someone else wrote).

| Finding | Verdict |
|---|---|
| **A malformed URL crashed the `open` server.** `decodeURIComponent` throws on `/%E0%A4%A`, in an async handler with no catch, and an unhandled rejection ends Node. Any page open in the browser could send it (a no-cors request to the port). A `%00` in the path did the same through `statSync`. | **Fixed:** the handler is wrapped (a bad request gets 400), NUL bytes are refused. Test sends both and checks the server is still up. |
| **DNS rebinding:** a web page that rebinds its own domain to 127.0.0.1 could read the page, including the resume handed over in it. | **Fixed:** only requests whose `Host` is `127.0.0.1:<port>` or `localhost:<port>` are answered (421 otherwise). Test sends a wrong Host. Also `X-Content-Type-Options: nosniff`. |
| Path traversal, binding | Already safe (resolved inside the app folder, 403 outside; listens on 127.0.0.1 only; tested since round 5). |
| Handoff text breaking out of the injected script | Already safe: `JSON.stringify` plus escaping `<` (covers `</script>` and `<!--`); U+2028/2029 are legal in modern JavaScript strings. |
| **`--out` or an MCP `out` could overwrite any file** with PDF or JSON bytes (`render_pdf out: ~/.bashrc`), which a prompt-injected agent could ask for. | **Fixed:** `render` only writes `.pdf`, `fit --out` and `export --out` only `.json` (`lib/out.js`). Not a sandbox: a `.pdf` or `.json` elsewhere can still be overwritten, and confining to the project folder would break legitimate use (a CV in another folder). The agent host's own permission prompt is the layer for that. Tests: library, CLI, MCP. |
| MCP read paths outside the project | Left as is, same reason: reading what the user points at is the tool's job. |

**Filter note:** for a local tool, "who can reach this?" matters as much as "what does it do?": a localhost port is reachable by every web page the user opens.

## Round 21: stress the rendering

Built a resume with 300 roles (2,100 bullets, 76 pages) and one with a single 100 KB description (19 pages), and ran them through `pages`, `render` and `ats-check`, then the editor in a real browser at 1440 px, then a full localStorage.

| Finding | Verdict |
|---|---|
| `pages` and `render` agree on both (76 and 19 pages), in about 3 s and 1.5 s; `ats-check` on the 76-page resume reads cleanly, in 4 s | Fine. Pinned by an engine test (150 roles, all three modes: the preview's page count equals the PDF's, the last role and its real bullet are in the text). |
| Editor typing latency | A normal resume: one keystroke settles in about 33 ms (two frames). The 300-role extreme: about 220 ms, noticeable but usable; nobody has 300 roles, so no optimisation (rule 6: not worth a round). |
| Full localStorage | **Not silent:** the header says "Not saved: storage is full. Remove the photo or clear site data to free space." and nothing is lost from the screen. (Photos are shrunk to a small JPEG on upload; only an imported backup can carry a big one, and the import refuses with its own message when it won't fit.) |
| Huge photo in an imported file | Left: it is stored as given, and the storage message above covers the failure. |

**Filter note:** no fault found; the round's value is a test that stops a future pagination change from breaking long documents. A clean result is a result: log it and move on.

## Round 22: keyboard-only walkthrough

Playwright, at 1440 and 390 px, using only the keyboard (scripts kept outside the repo, like the axe sweep).

| Check | Result |
|---|---|
| Tab through the whole app | 25 stops on desktop, 24 on a phone, then focus leaves the page (no trap). The first stop is "Skip to editor". |
| A visible focus indicator on every stop | Yes. Buttons and links use the global `:focus-visible` outline; text fields draw the ring on their `.field` (border and inset shadow), since the field's own outline is removed. |
| Section tabs | Roving tabindex: Right moves to the next tab and selects it, End and Home jump to the last and first. |
| Theme, resumes and "Add & arrange" popovers | Enter or Space opens; the next Tab goes into the panel; Escape closes and focus returns to the button that opened it. |
| Removing an entry, then undo | The Undo button is reachable by Tab and Enter restores the entry. |

No fault found, so no code changed. The first pass of the script reported nine text fields "without a ring": that was the script looking at the input instead of its field; recorded here so the next run starts from the right check.

**Filter note:** a clean walkthrough is the expected outcome for work that was done carefully in earlier rounds (steps 11–12 and round 9). Re-run the three scripts after any change to the editor's structure.

## Round 23: landing page copy

The landing page doesn't mention JSON Resume, backups, page languages, the CSV export or the plugin tools. Its sections have fixed heights (scroll scenes), so the only place a line fits without changing the layout is the FAQ.

| Change | Verdict |
|---|---|
| Two FAQ items (take the resume elsewhere; headings in another language) | **One kept.** Two overflowed the FAQ section and the closing band covered the last answer (caught only by looking at the page at 390 px and measuring; axe was clean). Kept "Can I take my resume to another tool?": backup file or JSON Resume, either opens again as a new resume (checked against the resume menu and the importer). The languages line dropped; it is in the README and changelog. |
| Plugin and engine tools on the landing page | Skipped: the page is about the editor, and the README covers the plugin; adding a section would change the layout the page was designed around. |
| Re-shooting screenshots | Not needed: nothing visual in the app changed. |

Axe on `/welcome/` at 1440 and 390: no violations, no horizontal overflow. Layout notes in `app/welcome/NOTES.md` §8.

**Filter note:** axe can't see overlap. After any copy change on a fixed-height page, measure the content's bottom against its section.

## 2026-12-15: start a section on a new page

**Idea:** the parked "start a section on a new page" (Reactive Resume `startOnNewPage`; RenderCV #190 asks for a manual break). Built as a per-section toggle; a free-floating manual break stays parked.

**Built:**
- **Model:** `sections.newPage`, a list of section ids, beside `order`, `hidden` and `added`. Default `[]`; `normalizeSections` keeps only known ids, deduplicated, so an old resume or backup without the field loads with everything off, and a backup keeps it (test in `library.test.js`). The engine reads it through the same normaliser, and `format` describes it.
- **Where it applies:** `startsNewPage(resume, mode, id)`. Single-column modes (Student, Professional): any section. Developer: main-column sections only. A side-column section isn't offered the toggle and a stored choice for it is ignored, because a break there would push only the narrow column down while the main column runs on: a gap, not a new page. The choice is kept, so it comes back on switching to a single-column mode.
- **Print and preview agree by construction:** the section gets `.r-new-page`. Print sets `break-before: page`; the pagination measurer in `Paper.jsx` sets `break-before: column`, since one column there is one printed page. Paper.jsx itself is unchanged, so markers and page count come from the same fragmentation engine as before.
- **UI:** a page button on each row of "Add & arrange", `aria-pressed`, labelled "Start <Section> on a new page"; the panel note says what it does (and "main column only" in Developer).

**Edge cases:** a hidden or empty section prints nothing, so its toggle has no effect. Chromium drops a forced break at the very top of a page, so a section that already starts a page doesn't add a blank one (same in the measurer). Marking the first section pushes it under the header onto page 2, leaving the header alone; that's the user's choice and the page count shows it. "Use the X order" resets order and visibility, not new-page choices.

**Not done:** "keep a section together" (already handled per entry, see above), a manual break inside a section.

**Print check:** engine tests added in `render.test.js` (one-page seed becomes two pages with the option, `match: true`, page 2 starts with that section; Developer side-column choice is ignored). They could not be run in this round's sandbox (no Chromium download allowed); run `npm run test:engine` before merging.

## 2026-12-15: several roles under one employer (built)

The parked item from the first table ("Kept, parked") and the proper model the 12-07 follow-up pointed to. Branch `claude/roles-at-one-company`.

**Model.** An experience entry may carry `roles`: earlier roles at the same company, most recent first, each `{postname, from, to, expdesc}`. The entry's own fields stay the latest role, so every existing entry is already valid and means the same thing. Considered and rejected: a company → roles[] shape (every saved resume, backup, example, skill and the format guide would need a rewrite, and a storage-key or format bump for no gain); a `group` id linking separate entries (reordering could split a group silently).

**Migration.** None needed and no key change: `normalizeResume` keeps `roles` only on experience, only when it is a non-empty array, keeps only object items and only the four role fields. A single-role entry has no `roles` key at all, before or after loading, so old saves and backups load byte-for-byte the same shape. The editor writes `undefined` (dropped by JSON) when the last role is removed. A role's text counts as content (`isResumeEmpty`).

**Print, and the ATS reasoning from 12-07.** Each earlier role prints as its own item in the same `.r-items` list, with its title, dates, the company repeated on the org line and its own bullets. So the PDF text reads "Title / dates / Company / bullets" for every role, which is what parsers tie together; nothing relies on inheriting the company from the line above. Visually `.r-earlier` tucks it under the latest role: 2px rule on the left, 10px indent, 4px less gap, company in the lighter ink. One shared rule for all three modes. Each role is its own `article`, so the existing break rules (`break-inside: avoid` per item, in print and in Paper's measurer alike) apply unchanged, and a long promotion history can still break between roles.

**Edge cases.**
- A role with no job title doesn't print, like an entry with none. Roles under an entry with no job title don't print either: the latest role is the anchor.
- Earlier roles have a plain To field, no "Present" box: only the latest role is current.
- Scope is experience only. Volunteering, education and custom sections drop a `roles` key (validate lists it).
- JSON Resume export: each role is its own `work` item with the company repeated (the schema has no roles). Import: back-to-back work items with the same non-empty company (and location) become one entry with roles, so export → import round-trips. A blank company never groups.
- Engine: `expectedContent` (ats-check, compare) expects each role as an entry with the company; the dates check covers role dates; `validate` reports unknown keys inside a role; the format guide and the eval mocks document `roles`.

**Editor access.** Each experience card ends with "Add an earlier role at this company". A role is a `fieldset` named "Earlier role N at this company", with the same labelled fields and a "Remove earlier role N" button. Adding focuses the new role's job title; removing returns focus to the add button.

**Not checked here:** printed PDFs. This machine had no Chromium and the Playwright download was refused, so the engine's render tests (including the new ATS order check in `engine/test/ats.test.js`) and the three-mode print check still need a run where a browser is available.

## 2026-12-15: Works offline, the versioning plan (then built)

Round 3 parked "Works offline" until a stale build after a release had a plan. This is that plan; it is built as described.

**Shape.** A small hand-written service worker, generated by the build: no dependency. `app/src/offline/precache.js` lists every file in `build/` (both pages, `welcome/` included, and the landing kit's runtime), skipping source maps, notes, `_redirects`, `robots.txt` and the kit's `_demo/` media (about 360 files, 4.9 MB, fetched once). A Vite plugin in `vite.config.js` writes it to `build/sw.js` after the landing kit is copied. Workbox was not needed: the logic is under 60 lines and tested.

| Question | Decision | Why |
|---|---|---|
| How is a new build detected? | The worker's version is a SHA-256 over every precached path and its bytes, written into `sw.js`. Any change to the build changes `sw.js`, so the browser installs it on its normal check (each page load, and when the tab comes back into view). | No manual version bump to forget; an unchanged build changes nothing. |
| How does it activate? | The new worker installs into its own cache (`shortlist-<version>`) and **waits**. The app shows "A new version is ready." with **Reload** and **Later**. Reload tells the waiting worker to take over, then the page reloads once. Later hides the notice; the new version starts on the next visit after every tab is closed. | Edits autosave to `localStorage`, but a silent swap mid-edit could still mix two builds in one tab. The user chooses the moment. The notice reuses the toast's look, at the top so it never covers Undo, in a `role="status"` live region. |
| What is served? | Cache-first from the current version's cache. A same-origin GET that isn't precached is fetched and kept. Offline, an uncached page falls back to the app's page. | One version is served whole, so old HTML never loads new scripts or the reverse. |
| Old caches? | On activate, every `shortlist-*` cache but the current one is deleted. | Only one version on disk. |
| A broken release? | Kill switch: `SHORTLIST_SW=off npm run build` writes a `sw.js` that activates at once, deletes every `shortlist-*` cache, unregisters itself and reloads open tabs from the network. Deploy that, then fix forward. A browser always fetches `sw.js` past the HTTP cache (GitHub Pages caches for up to 10 minutes), so a broken worker can always be replaced. | Recovery mustn't depend on the broken build behaving. |
| Where does it register? | Production builds only, over `https:` or on `localhost` (so `vite preview` can be checked), and never when `window.__SHORTLIST_IMPORT__` is set. | The engine serves the app on `127.0.0.1` and prints it in headless Chromium; `shortlist-resume open` hands files over the same way. Neither must see a cache. Also, `engine/scripts/build.js` copies only what `index.html` reaches, so `sw.js` is never in `engine/dist`. `vite dev` never builds a worker. |

**Not done.** The landing page doesn't register the worker itself; it's cached once the app has been opened. Offline behaviour was not checked in a real browser in this round: no Chromium could be installed in the build sandbox. Check with `npm run build && npx vite preview`, open `http://localhost:4173/`, wait for the worker, go offline in DevTools, reload: the app and `welcome/` should load. Then rebuild with a changed file, reload online: the notice should show.
