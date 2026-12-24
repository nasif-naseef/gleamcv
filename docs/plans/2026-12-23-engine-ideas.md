# Ideas for the GleamCV engine

2026-12-23. Four ideas for the next round of engine work, taken from how visual page builders are made, and why GleamCV does not become one.

## Decision: patterns, not a page builder

A visual page builder places things freely. GleamCV's promises run the other way: the page is a function of structured resume data and a template record, text order is fixed for parsers, every template passes the print, contrast and one-page checks, and "the preview is the PDF". Putting such a builder in the editor would let a person (or an agent) place text anywhere, which breaks the ATS order and the print checks, and it would add a large editor to a page whose bytes are capped by `check:size`. So none is added as a dependency.

Four of their ideas fit GleamCV's engine, roughly in order of value:

1. **Traits for template knobs.** A template's tweakable settings (`STYLE_KEYS`, `PAGE_OPTIONS`, a look's colour pairs and font pairs) are known as data, but each surface lists them its own way: the Look screen, `deal_styles` and `applyStyle` in the engine, `fit`, the format guide. One trait list per setting (name, type, allowed values, label, which templates honour it) would let the editor draw the controls, the MCP tools validate a style change and describe it to an agent, and `fit` read its ladder from the same place. It also gives agents one tool, "set these settings", in place of dealing cards to reach a single colour.
2. **One change log for undo and review.** Today the editor's undo toast, the agent change review (`review.js`: `diffResumes`, `revertChange`) and workspace versions (`list_versions`, `restore_version`) are three mechanisms. A builder keeps one stack of changes, whoever made them. A shared log of path-level changes (who, when, before, after) would let a person undo an agent's edit from the toast, review their own edits the same way, and let versions be points in that log.
3. **A storage interface.** `library.js` (localStorage), live sessions (`live.js`, the hosted Durable Object) and the engine's resume files are separate code paths that each handle saving, conflicts and versions. A small adapter interface (load, save with a version, list, watch) with those three behind it would make the version checks and "changed since you read it" handling one piece of code, and open the door to a file on disk as a live source for the desktop bundle.
4. **A recogniser stack for import.** The import reader already sorts lines into parts with heading and layout rules. Shaping those rules as a stack of recognisers, each with an `isPart(lines)` test and newest first, would let a new source (another export format, another language's headings) be added as one module with its own fixtures in the proof set, without touching the others.

## Not taken

- A drag-and-drop template designer. It could be done safely only by letting it pick parts and write a finish that goes through the same record lint and print check, which is what `npm run looks:sheet --part` and the record already do in code. Worth revisiting if people outside the project want to make templates.

## Done

- 2026-12-24, step (1), first part: `app/src/resume/settings.js` holds the page settings (values with the default first, labels, the Look screen's order, and how fit tightens them). `PAGE_OPTIONS`, the Look screen and fit read it, and the editor's fit steps moved to `app/src/looks/steps.js`, which the engine's `fit` now uses too. That closed a real gap: the engine's fit had its own ladder and would set the small text size on an older template, under the 9.5pt floor the editor keeps. Second part, the same day: the engine's `set_page_settings` tool, whose fields and description come from the same list and which refuses what the Look screen does not offer (`sizeAllowed` in `steps.js`, now also used by the Look screen). The write into a file shares `engine/lib/theme-file.js` with fit, so it keeps the file's look. Not done then: the hosted server's tools, where a live session already changes settings through `update_resume`.
- 2026-12-24, step (1), third part: the hosted server's live sessions have `set_page_settings` too (`hosted/src/server.js`), on the open resume. Its fields and description come from `engine/lib/settings.js` (`settingsShape`, `settingsRules`, now shared with the engine's tool, which take the caller's zod so the Worker bundles no second copy), and it refuses through the same `checkSettings`. It reads the open resume and writes it back at once rather than taking a version: a settings change touches only the theme, so there is no edit of the person's to redo, and a change made in between still fails the version check.

## Next step

Start with (1): a `traits` list in `app/src/resume/` read by the Look screen, `styles.js`, `fit.js` and the MCP tool descriptions, with a test that every surface lists the same settings.
