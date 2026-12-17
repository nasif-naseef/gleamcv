# GleamCV

![GleamCV: your resume, in its best light](app/public/welcome/share.jpg)

GleamCV is a free resume builder (it was called Shortlist until 0.2.0; everything you saved still opens). You answer one small question at a time, your real page takes shape beside you as you write, and you save it as a PDF. There is no account and no tracking. Your resume stays in your browser, and your own AI can help if you want it to.

It comes in four parts that share one engine:

- **The web app**, at [gleamcv.pages.dev](https://gleamcv.pages.dev/).
- **A connection for your AI** (Claude, ChatGPT and others), in the app and as a hosted address.
- **A plugin** for Claude and other agents.
- **A command line and MCP server**, [`gleamcv` on npm](https://www.npmjs.com/package/gleamcv).

## Use it

Open the web app and press **Start my resume**. It asks what the resume is for, then walks you through About you, Experience, Skills, Education and More, with your page on the right. **Look** changes the template and colour, **Save as PDF** prints the page you see. The page count in the preview is the page count of the PDF.

What it keeps, and where:

- **Your resumes, your job list and your settings** are saved in your browser's own storage, on your device. Nothing is uploaded.
- **A share link** holds the resume after the `#` in the address. Browsers never send that part to a server. Anyone with the link can read the whole resume, so share it like the resume itself.
- **A live AI session** is the one time a resume leaves your browser: a copy is kept on the server until 30 minutes after the session's page closes, then deleted. Details are on the [privacy page](https://gleamcv.pages.dev/welcome/privacy).

Other things it does: several resumes with undo, a cover letter for each, A4 or US Letter, page languages including right to left, backups and [JSON Resume](https://jsonresume.org) export, Word and plain-text export, an applications list, and old resumes read on your device (the file is never uploaded).

## Connect your AI

Optional. You review every change before it reaches your page.

- **In the app:** press **Connect AI**. Add GleamCV to Claude, ChatGPT or Claude Code once, then paste the message it gives you in a chat. The message holds a secret code that works until you stop the session. There is no account and no sign-in. **Ask your AI about this**, beside each part, writes the message for that part.
- **Without opening the app:** add `https://gleamcv.pages.dev/mcp` as a custom connector, no sign-in. [Add to Claude](https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=GleamCV&connectorUrl=https%3A%2F%2Fgleamcv.pages.dev%2Fmcp) · [Add to Cursor](https://cursor.com/install-mcp?name=gleamcv&config=eyJ1cmwiOiJodHRwczovL2dsZWFtY3YucGFnZXMuZGV2L21jcCJ9) · [Add to VS Code](https://vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F%257B%2522name%2522%253A%2522gleamcv%2522%252C%2522type%2522%253A%2522http%2522%252C%2522url%2522%253A%2522https%253A%252F%252Fgleamcv.pages.dev%252Fmcp%2522%257D). In ChatGPT on the web: [Plugins](https://chatgpt.com/plugins), +, Add custom MCP server (some plans do not allow it). Gemini, Perplexity, Grok and Mistral take custom connectors too; the steps are under **Connect AI** in the app. The assistant then writes your resume as a file and hands you a link that opens it in the app. Used this way, the server stores nothing.

See [hosted/README.md](hosted/README.md) for how the server works and what it limits.

## The plugin

For an agent that works with files on your computer. It brings the GleamCV skills (build, import, tailor, review, cover letter and more) and a local MCP server that prints the PDF on your machine. It is at an early stage. Needs Node.js 22.13 or newer, and Google Chrome or Chromium for PDFs.

| Agent | Install |
|---|---|
| Claude Code (2.1.275 or later) | `/plugin install gleamcv --marketplace nasif-naseef/gleamcv` in a session, or `claude plugin marketplace add nasif-naseef/gleamcv` and then `claude plugin install gleamcv@gleamcv` in a terminal |
| Claude Desktop | Download [gleamcv.mcpb](https://github.com/nasif-naseef/gleamcv/releases/latest/download/gleamcv.mcpb), open it and pick the folder for your resumes. It holds the tools, not the skills |
| Codex | `codex plugin marketplace add nasif-naseef/gleamcv`, then `codex plugin add gleamcv@gleamcv` |
| Gemini CLI | `gemini extensions install https://github.com/nasif-naseef/gleamcv` |
| VS Code (Copilot) | [Install the plugin](https://vscode.dev/redirect?url=vscode%3A%2F%2Fchat-plugin%2Finstall%3Fsource%3Dnasif-naseef%252Fgleamcv%26plugin%3Dgleamcv) |
| Cursor | [Add the MCP server](https://cursor.com/install-mcp?name=gleamcv&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsImdsZWFtY3YiLCJtY3AiXX0%3D), then `npx skills add nasif-naseef/gleamcv` for the skills |
| Others that read skills (OpenCode and more) | `npx skills add nasif-naseef/gleamcv`, and `npx -y gleamcv mcp` in the agent's MCP settings |

If Gemini CLI stops with "Unsupported file extension for extraction", clone the repository and run `gemini extensions link <the cloned folder>`.

The first `npx` run downloads about 100 MB (159 MB on disk) and can take 20 to 60 seconds; Claude Code may show "Failed to connect" while it does. Run `npx -y gleamcv doctor` once first (it also checks that this computer can print), choose Reconnect in `/mcp`, or start Claude Code with a longer wait, for example `MCP_TIMEOUT=60000 claude`. After that it starts in about a quarter of a second. The `.mcpb` includes everything, so it needs no download when it starts.

## The command line

```sh
npx gleamcv --help          # every command
npx gleamcv doctor          # can this machine print?
npx gleamcv example professional > cv.json
npx gleamcv validate cv.json
npx gleamcv render cv.json --out cv.pdf
npx gleamcv open cv.json    # opens it in the editor, as a new resume
```

It prints through the GleamCV web app in headless Chrome or Chromium, so the PDF matches the editor. More in [engine/README.md](engine/README.md).

## Develop

Needs Node.js 22.13 or newer, on an even-numbered line (22, 24, 26), to run the app's engine: the PDF reader (pdf.js) needs 22.13. The same minimum applies to the command line and the MCP server. To work on the code (tests and build) use Node.js 22.22.2 or newer: the test tools (Vitest, jsdom) need it and do not support the odd lines. CI runs the app tests and build on the newest Node 22 and on 24, and the engine tests on Node 22.13.0 (the minimum) and 24.

```sh
git clone https://github.com/nasif-naseef/gleamcv
cd gleamcv
npm install
npm run dev                # the editor and landing page at http://localhost:5173
npm test                   # the app's tests (Vitest)
npm run build              # the site, into build/
npm run preview            # serve build/ locally
npm run build:forward      # the old GitHub Pages address's forwarding pages (used by the forward test)
npm run landing:row        # re-draw the template row on the landing page
npm run build:engine       # then, from this folder: node engine/cli.js --help
```

The engine, hosted server, plugin, web-chat skill and the checks for each have their own commands: see [AGENTS.md](AGENTS.md). Plans and the decisions behind them are in `docs/plans/`. Read [PRODUCT.md](PRODUCT.md) and [DESIGN.md](DESIGN.md) before changing how anything looks or what it promises. Report security problems as [SECURITY.md](SECURITY.md) describes.

React 19, Vite, react-to-print, Vitest and Testing Library. The engine adds Playwright and pdf.js.

## Licence

MIT. See [LICENSE](LICENSE). The fonts keep their own open licences, listed in `app/src/fonts` and in `licenses.txt` in the build.
