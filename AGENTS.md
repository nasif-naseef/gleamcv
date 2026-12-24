# GleamCV

GleamCV (its earlier names are in CHANGELOG.md) is a local-first resume builder. React 19 and Vite 8. It edits a resume next to a live A4/Letter preview, then prints it to PDF through the browser. There is no account and no AI call inside the app. Everything lives in `localStorage`, and a resume leaves the browser only in a live AI session you start (the hosted Worker keeps a copy until 30 minutes after the page closes) or in a share link, which holds it after the `#` and sends nothing.

## Commands

Node 22.13 or newer is the one minimum to run the engine everywhere (root and engine `package.json`, the Desktop bundle's manifest, README); working on the repo needs the highest floor `package-lock.json` asks of Node 22 (22.22.2 today, jsdom), which the README states. A test in `engine/test/node-minimum.test.js` fails if they or the CI matrix disagree.

- `npm run dev`: start the dev server.
- `npm test`: Vitest with jsdom and Testing Library. **Run it after every change.**
- `npm run build`: writes `build/` (gitignored): the app (`app/index.html`), the landing page (`app/welcome/index.html`) and the privacy page. This is the one home, served by the Cloudflare Pages project in `pages/` at `https://gleamcv.pages.dev`.
- `npm run build:forward`: writes `build-forward/` (gitignored), the forwarding pages for the old GitHub Pages address (published once by hand at 0.2.0, gone since the repository rename); `npm run build:forward:worker` writes `build-forward-worker/`, the same pages for the Worker's own old address. They forward to the home address and carry saved resumes along (`app/forward/`, `app/src/move.js`, the addresses in `app/src/site.js`). `node scripts/try-forward.mjs` tries all three addresses in Chrome with the three builds and no network.
- `npm run landing:row`: photographs the templates for the landing page's moving row (list in `app/welcome/tools/row.mjs`, or `--ids a,b,c`) and rewrites the row in `app/welcome/index.html`.
- `npm run test:browser`: builds the site, then runs `browser/` in the installed Chrome (`GLEAMCV_CHROME=/path/to/chrome` to pick another) against `build/` on a local server, each path at 1440 and 390 wide: first visit, saving, editing, the look, check and PDF, resume files from 0.1.x, share links, two tabs, a full device, offline, keyboard only, reduced motion, and axe on every screen, dark and light. A request outside the local server fails the test. About 2 minutes; run one file with `npx vitest run --config browser/vitest.config.js first-path` after `npm run build`. Wait for the page with `expect.poll` (15 s), never a fixed pause; `browser/steps.js` has the shared steps.
- `npm run test:engine`: builds the app into `engine/dist` and runs the engine's tests (they print real PDFs, so they need Chrome/Chromium, or `GLEAMCV_CHROME=/path/to/chrome`).
- `claude plugin validate --strict . && claude plugin validate --strict plugin`: checks the marketplace and the plugin. Run it after touching either.
- `plugin/evals/`: behaviour tests for the skills (`claude plugin eval`); see its README for the command. They cost money: run them when you change a skill, not on every change. CI (`.github/workflows/ci.yml`) runs the app and engine tests and checks the packaging for Claude, Codex and Gemini; the evals workflow is manual.
- `npm run version:set -- 0.3.0` sets the version in every file that carries it; `npm run check:version` fails if they differ (`scripts/version.js` lists the places).
- `npm run check:size` (after `npm run build`): loads the editor's Start screen, a saved resume's editor and the landing page in Chrome on a first visit and compares the gzipped script, style and font bytes with `scripts/size-limits.json`. A limit is the measured size plus 5%; never raise one to make the check pass, change it only in a commit that says why. `node scripts/check-size.mjs --measure --files` lists every file (CI prints that list after the check, even when it fails); `--write` rewrites the limits. A request to anything but the local server fails it.
- `npm run looks:print -- --tier safe --quick` (also `middle`, `daring`): prints that tier's templates on A4 and Letter and reads the PDFs back. CI runs the three tiers as three jobs (all 108). Run it with `GLEAMCV_CHROME=/usr/bin/google-chrome`: any Chromium that Playwright downloads (seen on 156 and 160) prints some fonts as Type 3 glyphs without space characters, so the check fails there and not in the installed Chrome (159). The engine now tries Chrome and Edge before Playwright's Chromium; CI still names the path so a later browser install cannot change what is tested.
- CI (`.github/workflows/ci.yml`): app tests and build on Node 22 and 24, engine on 22.13.0 and 24, the template print check in three shards, the browser tests on the built site (`npm run test:browser`), hosted, plugin packaging. Only the publish job of `release.yml` holds a write token, and it does not install the repository's packages.
- `npm run sync:skills`: copies `plugin/skills/` to `skills/` after you change a skill. `npm run check:skills` fails if the copy is stale. `npm run sync:mocks` regenerates the evals' MCP mocks from the engine (after `npm run build:engine`).
- Deploys: one workflow, `.github/workflows/deploy.yml`, on every merge to main: waits for CI, builds once, deploys the Worker and the Pages project, checks `https://gleamcv.pages.dev`, then switches the Worker's own address to its forwarding pages; a failure puts the versions from before back. To roll back, run it with an older commit. The release day is `docs/release-0.2.0.md`.

## Where things are

The web app is in `app/` (Vite's `root`; `vite.config.js` and `package.json` stay at the repo root). The Claude plugin is in `plugin/` (`plugin/.claude-plugin/plugin.json`, then `skills/`, `agents/`). Only what the plugin needs at run time goes there, because that folder is what users install. The marketplace file is `.claude-plugin/marketplace.json` at the repo root.

Other agents use the same plugin:
- Codex: `plugin/.codex-plugin/plugin.json` and the marketplace `.agents/plugins/marketplace.json`.
- Gemini CLI: the extension is the repo root (`gemini-extension.json`; its context file is `GLEAMCV.md`).
- Gemini and `npx skills` read `skills/` at the root. That folder is generated: edit `plugin/skills/`, never `skills/`.
- Web chats with no MCP (claude.ai skill upload, Gemini Gems, custom GPTs): `web/`, a separate hand-written skill that ends with a share link made by a Python port of `share.js`; `npm run build:web-skill` writes `build/gleamcv-skill.zip`. See `web/README.md`.
- This file is the guide for every agent; `CLAUDE.md` and `GEMINI.md` import it.

- `app/src/resume/`: the data layer, plain JS, unit-tested next to each file.
  - `model.js`: the resume shape.
    - `emptyResume`, `normalizeResume`: every load goes through `normalize`, which drops bad input.
    - Section ids: `ENTRY_SECTIONS`, `TAG_SECTIONS`, `CORE_SECTIONS`, `OPTIONAL_SECTIONS`. Custom sections use the `custom-` prefix.
    - `PAGE_OPTIONS`, `sectionOrder`, `visibleSections`.
  - `useResume.js`: the editing hook. All edits go through it, and storage writes happen *outside* state updaters, because StrictMode runs updaters twice.
  - `library.js`: multiple resumes and the backup file format (`backupFile`, `parseBackup`, `importResume`).
  - `store.js`: the storage interface (`load`, `save` with a version, `list`, `watch`) and its one version check. `browserStore.js` is localStorage behind it (a key's version is its saved text); `useSaved.js` holds a key in the editor and saves only over the copy last read, so another tab's newer copy is never written over. A live session's is `hosted/src/store.js`.
  - `modes.js`: the three audience modes, `student`, `professional` and `developer`. Each sets the layout and the default section order.
  - `jobs.js`: the applications tracker. `i18n.js`: headings for the page languages. `inline.jsx`: `**bold**`, `*italic*` and link formatting, with safe hrefs.
- `engine/`: the npm package `gleamcv` (CLI, MCP server and library): `validate`, `pages`, `render`, `text`, `open`, `format`, `example`, `ats-check`, `compare`, `mcp`, `doctor`. `lib/format.js` builds the file-format guide from the app's model and the editor's labels (`sections.js`); `examples/` holds one example file per mode. It renders by loading the built app in headless Chromium and printing it, so it never reimplements layout. `dist/` (gitignored) holds the app's model bundled for Node and the editor build: run `npm run build:engine` after changing the app.
- `hosted/`: the remote MCP server for web chats (Cloudflare Worker `shortlist-resume-mcp`: `/mcp` is stateless and stores nothing; live sessions keep one resume each, until 30 minutes after the page closes; on its own old address it serves the forwarding pages). `pages/`: the website's Cloudflare Pages project, whose function passes `/mcp`, `/api` and `/.well-known` to that Worker. It bundles the engine's pure modules; its own `package.json`. `npm run test:hosted`. See `hosted/README.md`.
- `app/src/ui/`: the editor (the room, the glass bars, the panel with the writing and finishing screens, the page). Its `README.md` says how it is built. `AppProvider.jsx` holds the open resume and everything that belongs to it.
- `app/src/component/preview/`: the printed page (`ResumePreview`, `CoverLetter`, `Paper`). `app/src/component/resumestyling.css`: the printed page's styles. `app/src/ui/paper.css` and `print.css`: the sheet on screen and what the browser prints.
- `app/src/resume/fieldHelp.js`: the field labels and hints for the entry sections. The engine's format guide reads it.
- `app/welcome/`: the landing page and privacy page (plain HTML, CSS and one script; the page script is a file, never inline). `app/forward/`: the forwarding pages of the two old addresses. `app/src/component/SharedView.jsx`: what a share link opens (its styles are `shared.css`). `designs/`: four frozen redesign experiments, not the live app.
- `docs/plans/`: dated plans with decision logs. The current direction is `2026-12-07-plugin-brainstorm.md`, which turns this into a plugin for Claude and other agents.
- `PRODUCT.md`, `DESIGN.md`: product context and the design system. Read them before UI work.

## Contracts: don't break these

- **Storage keys:**
  - The first resume is `resume:v2`. Others are `resume:v2:<id>`, listed in `resumes:index` = `{active, items: [{id, name}]}`. The first resume's id is `"main"`.
  - Applications are under `jobs:v1`.
  - Each resume's change log (undo across reloads) is `shortlist:log:<id>` (`changelogStore.js`). It only helps: a save that finds storage full removes the logs first (`browserStore.js`).
  - Changing a key loses users' data, so add a migration instead (see `migrateLegacyStorage`).
- **Backup file:** `{format: "shortlist", version: 1, exportedAt, name, resume}`. The old id `"custom-resume-generator"` must keep importing (`LEGACY_BACKUP_FORMATS`). Importing always creates a new resume and never overwrites one.
- **Printed QR codes:** `app/src/resume/qrBase.js` is frozen; codes already printed are read with it. A better word list is a new payload kind in `share.js`, next to the old one.
- **CLI hand-off:** `gleamcv open` serves the app with `window.__SHORTLIST_IMPORT__ = {id, text}`. `consumeHandoff` in `library.js` imports it once per id, as a new resume. An optional `before` (the previous version, from a workspace) is kept under `shortlist:review:<id>` for the change review (`review.js`).
- **The preview is the PDF.** Page count in the preview must match the printed PDF. After any change to `resumestyling.css` or `preview/`, check a printed PDF in all three modes, not just the tests.

## Conventions

- Plain JavaScript with JSX, no TypeScript. Small modules, and a test beside each data module.
- jsdom doesn't open popovers. In tests, query with `{ hidden: true }` or use `fireEvent`.
- There's no Prettier config. If you format, use `--print-width 130` and only on files you touched.
- UI copy is plain and short. Accessibility matters: labels, focus order, `aria-*`. Check new UI at 1440px and 390px widths.
- Record decisions and their reasons in the relevant `docs/plans/` file.
