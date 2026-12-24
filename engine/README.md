# gleamcv

The engine behind [GleamCV](https://github.com/nasif-naseef/gleamcv): validate, render and check resumes from a JSON file. It prints the PDF **through the GleamCV web app itself**, so the PDF is exactly what the editor previews, page breaks included. Website: [nasif-naseef.github.io/shortlist-resume](https://gleamcv.pages.dev/).

It works on its own, and it's what the GleamCV skills call from any agent (Claude Code, Codex, Gemini CLI, …). There's no AI in it and it makes no network calls: everything runs on your machine. The assistant that calls it reads what the tools return (your resume, the text of a PDF you ask it to read), and that goes to the assistant's provider.

```sh
npx gleamcv validate resume.json     # is the file valid? what would the app drop or change?
npx gleamcv pages resume.json        # page count, as the editor's preview shows it
npx gleamcv render resume.json --out cv.pdf
npx gleamcv render resume.json --letter   # the cover letter instead
npx gleamcv render resume.json --no-source   # without the resume data attached (see below)
npx gleamcv render resume.json --paper letter   # on US Letter instead of the file's paper (A4 by default)
npx gleamcv text cv.pdf              # the text an ATS parser would read
npx gleamcv ats-check resume.json --keywords "SQL, Kafka"   # what an ATS would read, checked
npx gleamcv match resume.json ad.txt   # which names and repeated words in a job ad the resume has or lacks
npx gleamcv compare old-cv.pdf resume.json   # what an import lost, and numbers or names it added
npx gleamcv compare resume.json resume.acme.json   # the same for a tailored copy
npx gleamcv fit resume.json --pages 1 --out resume.json   # tighten spacing, margins, size; never the words
npx gleamcv export resume.json --out resume.jsonresume.json   # JSON Resume, for other tools
npx gleamcv export resume.json --format text   # plain text for application forms (--out cv.txt to save)
npx gleamcv export resume.json --out cv.docx   # Word, one column (the format follows --out, or give --format docx)
npx gleamcv open resume.json         # edit it in the web editor (imported as a new resume; in a workspace, with the changes since the previous version to review)
npx gleamcv format                   # the file format: every field and allowed value
npx gleamcv example developer        # a complete example file (student, professional, developer)
npx gleamcv share cv.json            # a read-only link to the resume (in the link's #, never uploaded)
npx gleamcv mcp                      # run as an MCP server (stdio)
npx gleamcv doctor                   # can this machine print? Node, browser, a test page
```

Add `--json` to any command for machine-readable output. Exit codes: `0` ok, `1` failed, `2` usage mistake.

**Resume files:** a GleamCV backup ("Save file" in the editor: `{ "format": "shortlist", "version": 1, "name", "resume" }`), a bare resume object, or a [JSON Resume](https://jsonresume.org) file from another builder, converted as it is read (`validate` says so), or a PDF that `render` printed.

**Tagged PDFs:** `render` marks headings, lists and links in the PDF and sets its language, which screen readers use; the printed page and the text are the same (checked with pdf.js and pdftotext on five templates, tagged and not). It adds about 12 KB. `--no-tags` leaves it out. Nothing shows that applicant systems read tags.

**The resume inside the PDF:** `render` attaches the resume's backup file to the PDF it prints (an embedded file named `shortlist-resume.json`, marked as the PDF's source). Drop that PDF on the editor's Open file, or pass it to any command here, and you get the editable resume back, exactly. The printed page and the text an ATS reads are the same with or without it; most PDF readers list it under attachments, so anyone who gets the PDF can read it. The copy holds only what that PDF shows: no hidden sections or entries, no cover letter inside a resume (or resume inside a letter), no hidden photo. A share link follows the same rule. If you'd rather not send your data along inside the file, use `--no-source` (MCP: `include_source: false`). PDFs printed from the browser (the editor's own Download PDF) can't carry it; for those, keep the backup file. Incoming PDFs are size-capped and the data goes through the same checks as a backup file.

**A browser for printing:** `render` and `pages` use Chrome, Edge or Chromium. Chrome or Edge is used first. If neither is installed, `npx playwright install chromium` works, but that build prints some fonts as shapes without space characters, so `ats-check` can fail on the result. Or set `GLEAMCV_CHROME` to a browser executable. No browser is bundled.

## As an MCP server

`gleamcv mcp` serves the same operations as MCP tools: `resume_format`, `example_resume`, `validate_resume`, `count_pages`, `fit_to_pages`, `set_page_settings`, `render_pdf`, `export_resume`, `pdf_text`, `ats_check`, `check_resume`, `match_job_ad`, `compare_resumes`, `deal_styles`, `apply_style`, `share_link`, `open_editor` and `preview_resume`, plus the workspace tools. Paths are relative to the folder the client starts it in, or to `--dir` when you give one.

It also offers four prompts, for apps that have no GleamCV skills (Claude Desktop shows them in its prompt menu): `build_resume`, `review_resume`, `tailor_resume` (takes the job ad) and `cover_letter`. Each points at the tools and carries the plugin's rules: never invent facts, ask before saving. The file format is also a resource, `gleamcv://format`.

- **Claude Desktop (one click):** download `gleamcv.mcpb` from the [latest release](https://github.com/nasif-naseef/gleamcv/releases/latest) and open it. Claude Desktop asks for your resume folder and runs the server with Node it ships. Build it yourself with `npm run build:mcpb` at the repo root.
- **Claude Code:** `claude mcp add gleamcv -- npx -y gleamcv mcp` (or install the GleamCV plugin, which includes it).
- **Claude Desktop, Cursor, and other clients with an `mcpServers` JSON config:** these don't start the server in your resume folder, so name it with `--dir` (or the `GLEAMCV_DIR` environment variable). The folder must exist; `~` means your home folder.
  ```json
  { "mcpServers": { "gleamcv": { "command": "npx", "args": ["-y", "gleamcv", "mcp", "--dir", "~/Documents/Resumes"] } } }
  ```
- **The preview in the chat (MCP App):** in hosts that support MCP Apps, such as Claude Desktop, `preview_resume`, `save_resume`, `patch_resume` and `apply_style` show the printed pages inside the chat, with the page count and an Open in editor button (it calls `open_editor`). The pictures are drawn from the real PDF, printed the same way as `render_pdf`, so the preview is the PDF. The page is served as `ui://gleamcv/preview.html` and loads nothing from the network. Drawing the pages needs `@napi-rs/canvas`, which npm installs with `pdfjs-dist` on most systems; without it the preview shows the page count only. Text-only hosts, such as Claude Code, get the same text results as before, plus `structuredContent`.
- **Codex:** `codex mcp add gleamcv -- npx -y gleamcv mcp` (or install the GleamCV plugin).
- **Gemini CLI:** `gemini mcp add --scope user gleamcv npx -y gleamcv mcp` (or install the GleamCV extension).

(Tested with Codex CLI 0.174 and Gemini CLI 0.72.)

### The workspace tools

The server also keeps one person's resumes and applications in the folder it starts in, so an agent can make, curate and track them across sessions:

- `workspace_status`: every resume file, the master each tailored copy came from and the job it is for, how many earlier versions are kept, applications by status, follow-ups due (10+ days without a change) and resume files that applications name but that are missing.
- `save_resume`, `patch_resume` (set, insert and remove by path, all or none): write through the app's normaliser and report what didn't stick. A template change brings that template's own look, reported apart as `look`. Each keeps the version it replaces in `.shortlist/history/`.
- `list_versions`, `restore_version`: go back to any earlier version; restoring keeps the current one too.
- `tailor_resume`: copies a master to `resume.<company>-<role>.json` and records the job, in `.shortlist/workspace.json`.
- `track_application`, `list_applications`: `applications.json`, the editor's Applications file. Same company and role updates instead of duplicating; notes are dated and kept. `followUp` sets a follow-up date; `interview` and `contact` each add one to the application's list. `list_applications` with `due: true` lists only follow-ups that have come.
- `list_templates`: the printed templates, to set with `patch_resume`.

Every MCP tool writes only inside the folder (symbolic links are followed before the check), or in the one extra folder you name with `GLEAMCV_OUT_DIR`. An export or PDF never replaces a resume or `applications.json`, and any tool that changes a resume file keeps the version it replaces. `compare_resumes` reads only from the same folders. The command line, which you run yourself, can still read and write any path.

### Style ideas

`deal_styles` deals looks from a seed, the same hand the editor's Style ideas deal: each card is a template with its own colours, font, text size and spacing, and every colour passes contrast on the white page. The same seed, round and nudges always deal the same cards. Like the editor, an assistant keeps the seed to itself and offers to deal again, safer or bolder. Re-roll with `round` + 1 and the codes already shown in `exclude`; steer with nudges (`quieter`, `bolder`, `denser`, `airier`, `warmer`, `cooler`, `serif`, `sans`, `one-column`, `two-column`). `apply_style` puts the picked card on a resume file: its template, with the card's colours, font and spacing kept as changes to that template, which the editor can reset.

## As a library

```js
import { readResumeFile, render, extractText } from "gleamcv";
const { resume } = await readResumeFile("resume.json");
const { pages, match } = await render(resume, { out: "cv.pdf" });
```

## Releasing

Run `npm run version:set -- 0.3.0` at the repository root in a PR: it sets the version in `engine/package.json`, `engine/manifest.json`, `engine/server.json` (both places), `hosted/package.json`, the root `package.json` and lockfile, the plugin manifests and the exact pins in `plugin/.mcp.json` and `gemini-extension.json`. `npm run check:version` (and a test, and CI) fails when any of them differ. In the same PR, rename "Unreleased" in `CHANGELOG.md` to the version and write a few plain sentences under it: they are the GitHub release's text, and the release stops without them. Once it is merged, open Actions > **Release gleamcv** > **Run workflow** and type the version. The workflow tests, publishes to npm with provenance, then creates the tag `gleamcv-v<version>` and the GitHub release, and attaches `gleamcv.mcpb`. Pushing that tag by hand does the same. It needs the repository's `NPM_TOKEN` secret, and running it again for a version already on npm only refreshes the release files.

Publishing a GitHub release for the tag makes the workflow attach `gleamcv.mcpb`, the Claude Desktop bundle, to it.

To list the new version in the [MCP Registry](https://registry.modelcontextprotocol.io) (after npm has it; `mcpName` in `package.json` is how the registry checks the npm package is ours), run once from `engine/`, with [`mcp-publisher`](https://modelcontextprotocol.io/registry/quickstart) installed:

```
mcp-publisher login github && mcp-publisher publish
```

## Developing

From the repo root: `npm run build:engine` (builds the app and copies the editor into `engine/dist`), then `npm test --workspace engine`. `npm run test:engine` does both.

## What `ats-check` checks

It prints the resume, reads the PDF's text layer the way a parser does, and compares it with what the resume says:

- **Readable characters:** nothing the parser can't map to text.
- **Contact details:** name, email, phone, location and links are all readable.
- **The name first:** warns if anything is printed above the name, which parsers read as the name.
- **Headings as words:** e.g. "Experience", not "E X P E R I E N C E".
- **All content present:** every title, organisation, date and bullet.
- **Dates a parser can place:** warns when a date has no four-digit year ("03/22", "Summer"); "Present" is fine.
- **Reading order:** each job's bullets come after that job and before the next.
- **Length** against the mode's norm, and whether **the chosen font was embedded**.
- **Notes** on two-column layouts and photos.
- **Optional job-ad keywords** (`--keywords`), matched as whole words.

Failures exit with code 1. Judging whether the resume is *good* is the job of the GleamCV skills, not this command.

## What `compare` checks

`compare <source> <target>` checks whether a new version of a resume lost anything or added numbers or names. It judges the lines it can and says how many that was out of how many there were. The source can be a PDF, a text or Markdown file, or a resume file. The target is usually a resume file.

- **Lines not covered:** each source line of three or more words where fewer than 60% of its words (ignoring words like "the" and "by") appear anywhere in the target. These are lost, or reworded so far that they no longer match.
- **Numbers only in the target:** `1,200` and `1200` count as the same number.
- **Names only in the target:** capitalised words (Mixpanel, AWS), plus words with inner capitals or digits (TypeScript, S3). The first word of a sentence doesn't count. The page's own words, such as headings and "Present", are ignored in every page language.

It can't judge meaning, so each item is something to check, not proof of a fault. It exits 1 when there's anything to check. Word files aren't read: save them as PDF or text first, or pass the text you read to the `compare_resumes` MCP tool as `sourceText`.
