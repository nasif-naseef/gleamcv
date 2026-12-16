# Shortlist

![Shortlist: your resume, in its best light](app/public/welcome/share.jpg)

Shortlist is a free resume builder. You answer one small question at a time, your real page takes shape beside you as you write, and you save it as a PDF. There is no account and no tracking. Your resume stays in your browser, and your own AI can help if you want it to.

It comes in four parts that share one engine:

- **The web app**, at [shortlist-resume-mcp.shortlist-resume.workers.dev](https://shortlist-resume-mcp.shortlist-resume.workers.dev/).
- **A connection for your AI** (Claude, ChatGPT and others), in the app and as a hosted address.
- **A plugin** for Claude and other agents.
- **A command line and MCP server**, [`shortlist-resume` on npm](https://www.npmjs.com/package/shortlist-resume).

## Use it

Open the web app and press **Start my resume**. It asks what the resume is for, then walks you through About you, Experience, Skills, Education and More, with your page on the right. **Look** changes the template and colour, **Save as PDF** prints the page you see. The page count in the preview is the page count of the PDF.

What it keeps, and where:

- **Your resumes, your job list and your settings** are saved in your browser's own storage, on your device. Nothing is uploaded.
- **A share link** holds the resume after the `#` in the address. Browsers never send that part to a server. Anyone with the link can read the whole resume, so share it like the resume itself.
- **A live AI session** is the one time a resume leaves your browser: a copy is kept on the server until 30 minutes after the session's page closes, then deleted. Details are on the [privacy page](https://shortlist-resume-mcp.shortlist-resume.workers.dev/welcome/privacy).

Other things it does: several resumes with undo, a cover letter for each, A4 or US Letter, page languages including right to left, backups and [JSON Resume](https://jsonresume.org) export, Word and plain-text export, an applications list, and old resumes read on your device (the file is never uploaded).

## Connect your AI

Optional. You review every change before it reaches your page.

- **In the app:** press **Connect AI**. It gives you a private address and three steps for Claude, ChatGPT, Claude Code or Cursor. The address works until the session ends.
- **Without opening the app:** add `https://shortlist-resume-mcp.shortlist-resume.workers.dev/mcp` as a custom connector. In Claude: Settings, Connectors, Add custom connector. In ChatGPT: Settings, Connectors, then add a custom connector; if you do not see it, turn on developer mode in Settings first. The assistant then writes your resume as a file and hands you a link that opens it in the app. This address stores nothing.

See [hosted/README.md](hosted/README.md) for how the server works and what it limits.

## The Claude plugin

In Claude Code (2.1.275 or later):

```
/plugin install shortlist --marketplace nasif-naseef/shortlist-resume
```

Or in two steps: `/plugin marketplace add nasif-naseef/shortlist-resume`, then `/plugin install shortlist@shortlist`. The plugin is at an early stage (see `docs/plans/2026-12-07-plugin-brainstorm.md`).

- **Claude Desktop:** download `shortlist-resume.mcpb` from the [latest release](https://github.com/nasif-naseef/shortlist-resume/releases/latest) and open it (or drag it into Settings > Extensions). Pick the folder for your resumes when it asks. Printing PDFs needs Google Chrome or Chromium.
- **Codex:** `codex plugin marketplace add nasif-naseef/shortlist-resume`, then `codex plugin add shortlist@shortlist`.
- **Gemini CLI:** `gemini extensions install https://github.com/nasif-naseef/shortlist-resume`. If it stops with "Unsupported file extension for extraction", clone the repository and run `gemini extensions link <the cloned folder>` instead (tried with Gemini CLI 0.72.1).
- **Other agents that read skills** (Cursor, Copilot, OpenCode and others): `npx skills add nasif-naseef/shortlist-resume`, plus the MCP server (`npx -y shortlist-resume mcp`) in the agent's MCP settings.

The first `npx` run downloads about 100 MB (159 MB on disk) and can take 20 seconds or more; Claude Code may show "Failed to connect" while it does. Run `npx -y shortlist-resume doctor` once first, or start Claude Code with a longer wait, for example `MCP_TIMEOUT=60000 claude`. After that it starts in about a quarter of a second. The `.mcpb` includes everything, so it needs no download when it starts.

## The command line

```sh
npx shortlist-resume --help          # every command
npx shortlist-resume doctor          # can this machine print?
npx shortlist-resume example professional > cv.json
npx shortlist-resume validate cv.json
npx shortlist-resume render cv.json --out cv.pdf
npx shortlist-resume open cv.json    # opens it in the editor, as a new resume
```

It prints through the Shortlist web app in headless Chrome or Chromium, so the PDF matches the editor. More in [engine/README.md](engine/README.md).

## Develop

Needs Node.js 20.19 or newer (22.12 or newer on the 22 line): that is what Vite requires. The command line alone needs Node 20.

```sh
git clone https://github.com/nasif-naseef/shortlist-resume
cd shortlist-resume
npm install
npm run dev                # the editor and landing page at http://localhost:5173
npm test                   # the app's tests (Vitest)
npm run build              # the site, into build/
npm run preview            # serve build/ locally
npm run build:forward      # the pages GitHub Pages serves (they forward to the home address)
npm run landing:row        # re-draw the template row on the landing page
npm run build:engine       # then, from this folder: node engine/cli.js --help
```

The engine, hosted server, plugin, web-chat skill and the checks for each have their own commands: see [AGENTS.md](AGENTS.md). Plans and the decisions behind them are in `docs/plans/`. Read [PRODUCT.md](PRODUCT.md) and [DESIGN.md](DESIGN.md) before changing how anything looks or what it promises. Report security problems as [SECURITY.md](SECURITY.md) describes.

React 19, Vite, react-to-print, Vitest and Testing Library. The engine adds Playwright and pdf.js.

## Licence

MIT. See [LICENSE](LICENSE). The fonts keep their own open licences, listed in `app/src/fonts` and in `licenses.txt` in the build.
