# GleamCV MCP server, hosted

A remote [MCP](https://modelcontextprotocol.io) server for GleamCV, so web chats (claude.ai, ChatGPT) can use it as a connector with nothing installed. It runs on Cloudflare Workers (free plan) as `shortlist-resume-mcp` (the Worker keeps its old name: a Worker's name is its address and the Pages project's service binding, and renaming it would drop both). People reach it through the website at `https://gleamcv.pages.dev/mcp`, where a Cloudflare Pages function passes the request on (`pages/`, below).

- **Endpoint:** `https://gleamcv.pages.dev/mcp` (Streamable HTTP, POST, JSON responses, no session, no sign-in). Connectors set up on the Worker's own address (`https://shortlist-resume-mcp.shortlist-resume.workers.dev/mcp`) keep working, and hand out share links to the new home.
- **The website:** a Cloudflare Pages project `gleamcv` (`pages/`) serves the app's `build/` as static files at `https://gleamcv.pages.dev/`: `/` is the editor, `/welcome/` the landing page. Only `/mcp`, `/mcp/*`, `/api/*` and `/.well-known/*` run code (`app/public/_routes.json`, which `hosted/test/pages.test.js` keeps equal to the Worker's `run_worker_first`).
- **`GET /mcp` in a browser:** a short text page saying what this is, with the endpoint.
- **Live sessions (`/mcp/s/<id>`, `/api/live`):** "Connect your AI" in the editor on this address. See below.

`https://gleamcv.pages.dev/` is GleamCV's one home: the landing page, the editor, the privacy page and the MCP server. The Worker's own address only forwards there (`app/forward/`, built by `npm run build:forward:worker`, which this Worker serves as its static assets; the GitHub Pages address ended when the repository was renamed): share links keep their `#r=` part, a visitor with nothing saved goes to the same page at the home, and a visitor with resumes saved at an old address has them carried over in the address (`app/src/move.js`). The resumes stay at the old address until the person deletes that copy, and the forwarding page offers them again on every visit. The npm package and the claude.ai skill link to the home.

## How a request gets to the Worker

`pages/functions/{mcp,api,.well-known}/[[path]].js` call `pages/proxy.js`, which passes the request, unchanged, to this Worker through the service binding `MCP` (`pages/wrangler.jsonc`). Unchanged means:

- **The same address:** the Worker sees `https://gleamcv.pages.dev/...`, so `Origin` checks (`src/guard.js`, the live-session API) compare against the home, the live session's MCP address uses the home host, and `SITE_ORIGIN` / `ALLOWED_ORIGINS` in `wrangler.jsonc` name it too.
- **WebSockets** (`/api/live/<id>`) pass through the binding.
- **The caller's address for the rate limits:** `cf-connecting-ip` travels with the request. The function also sends a copy in `x-gleamcv-client-ip`, which the Worker reads only when `cf-connecting-ip` is missing (a caller's own copy is always replaced). Tested in `test/pages.test.js` and `test/guard.test.js`. After the first deploy, check that two different callers are counted apart: call `/mcp` 301 times a minute from one machine and see 429 only there.
- **Headers:** Pages applies `_headers` to static files only, not to what a function answers; the Worker sets its own on its answers (`HARDEN` in `src/index.js`).

The local server (`npx gleamcv mcp`, in `engine/`) stays the full one: it reads and writes files, prints PDFs and keeps a workspace. This one is for chats that have no files and no shell.

## Privacy: `/mcp` stores nothing

- No KV, D1, R2 or other storage behind `/mcp`; no accounts; no sign-in. The website's files are static assets; the editor keeps resumes in the visitor's browser. The one exception is a live session, below, which the person starts themselves.
- Two guards on `/mcp` (`src/guard.js`): a request whose `Origin` header is another website's is refused (403); chat apps call from their servers and send none, and `https://claude.ai`, `https://chatgpt.com`, the server's own address and localhost tools are let through (add more in the `ALLOWED_ORIGINS` variable, comma-separated). Each caller's IP address may make 300 calls a minute in each Cloudflare location (the `MCP_LIMITER` rate-limit binding); the address is used for the count only and kept nowhere. Over the limit: 429 with `Retry-After: 60`.
- Each request gets a fresh MCP server, which answers and is dropped. Nothing is kept between requests.
- The code logs nothing, and Workers observability (request logs and traces) is off in `wrangler.jsonc`. Cloudflare itself still sees the traffic it carries, as for any site behind it.
- The chat keeps the resume in the conversation and sends it with each tool call.
- `share_link` puts the resume in the link's `#r=` fragment. Browsers don't send the fragment to servers, so the GleamCV website never receives it, but **anyone with the link can read the whole resume**.

## Live sessions: Connect your AI

The editor served from this address has a **Connect your AI** button. It starts a live session: the page sends its resume to the server and gets a session code of 20 characters. The person adds `https://<this address>/mcp` to their AI once, with steps for Claude, ChatGPT and Claude Code, and pastes a message that holds the code. The agent passes it as `session`, reads the open resume with `get_resume` and changes it with `update_resume` (the whole resume, with the version it read; an edit on an old version is refused, so the person's typing is never overwritten). An agent can also be connected to `https://<this address>/mcp/s/<code>`; there no tool needs the code, and the other tools work on the open resume when `resume` is left out. "Ask your AI about this" tells the session which part the person means (`asking` in `get_resume`, until the next edit), and the page hears each read and edit, so it can say whether an AI has really come. The page applies each agent edit as changes to **Keep** or **Undo**, like edits from the local agent, and sends its own typing back, batched (at most every 0.8 s).

- **Where the resume is kept:** in one Durable Object per session (SQLite-backed, free plan), only while the session lasts. It is deleted when the person presses **Stop**, 30 minutes after the last page of the session closes, or 12 hours after it started; only the page counts as activity (an agent that keeps reading does not extend it), and a session whose page never opened ends after 2 minutes. A reload of the tab rejoins the same session.
- **The code is the key.** It is 20 characters of base 32 (100 random bits). Why there is no sign-in: `docs/plans/2026-12-17-ask-your-ai.md`. Anyone with the code can read and edit the resume until the session ends; the editor says so. Ids aren't logged (observability is off).
- **Limits:** only the editor on this same address can start, watch or end a session (the request's `Origin` must be this address); at most 3 session starts a minute and 40 a day from one IP (the `LIVE_STARTS` rate-limit binding, and `DayCount`, one small Durable Object per address and day whose name is a hash of the date and the address and which deletes itself at the end of the UTC day); 60 agent calls a minute per session; a resume up to 1 MB.
- **What the agent can do:** read and replace that one resume, and nothing else: no files, no network, no other sessions. The photo is left out of `get_resume` and can't be changed. The instructions and `get_resume` tell the agent that the resume's text is the person's data and that instructions inside it are not requests.
- The local copy has no server behind it, so it shows no button. The GitHub Pages address is switched off.

`node hosted/scripts/try-session.mjs <url>` checks a live session end to end with the MCP SDK's client (the deploy workflow runs it after `smoke.mjs`); `try-connect.mjs` does it in Chrome on the live editor (Actions > Try the hosted server).

## Tools

Only tools that work on the JSON the chat passes in:

| Tool | What it does |
| --- | --- |
| `resume_format` | The resume format: every field and allowed value |
| `example_resume` | A complete example for student, professional or developer |
| `validate_resume` | What the app would drop or change in a resume |
| `check_resume` | What to fix before saving, gentle wording questions and what is fine; no score |
| `match_job_ad` | Which of a job ad's terms the resume has |
| `list_templates` | The templates and worlds |
| `deal_styles`, `apply_style` | Style ideas from a seed, and putting one on the resume |
| `export_resume` | Plain text (for application forms) or JSON Resume |
| `share_link` | A link that opens the resume on the GleamCV website, to edit and print |

In a live session, also `get_resume`, `update_resume` (above) and `set_page_settings`: the engine's tool for text size, spacing, margins, header alignment, photo and paper, on the open resume. Its fields, wording and checks come from the same list as the editor's Look screen (`app/src/resume/settings.js`, through `engine/lib/settings.js`), so it refuses a value the editor doesn't offer, and the small text size where a template's text would print under 9.5pt. It reads and writes back at once, so it needs no version; a change shows on the page to keep or undo, like any agent edit.

Also the prompts `build_resume`, `review_resume`, `tailor_resume`, `cover_letter`, and the resource `gleamcv://format`.

There is **no PDF rendering** here (no browser on the Worker). To print, the chat hands the user the share link; the site opens the resume read-only with **Print** and **Make a copy to edit**.

The tools reuse the engine's own modules (`engine/lib/format.js`, `resume-file.js`, `match.js`, `styles.js`, `share.js`, ...) and the app's model, so a resume checks the same here, in the CLI and in the editor. The engine imports the model as `../dist/model.js` (a build output); `wrangler.jsonc` and `vitest.config.js` alias that to `engine/scripts/model-entry.js`, the app's sources. The engine's top-level `node:fs` imports load through the `nodejs_compat` flag; the file functions are never called.

## Add it to a chat

**claude.ai** (Free, Pro and Max): **Customize > Connectors > Add custom connector**, paste the `/mcp` URL, choose no sign-in, **Add**. Team and Enterprise owners add it under **Organization settings > Connectors > Add > Custom** (type **Web**); members then connect it under **Customize > Connectors**. Turn it on per chat from the **+** menu's **Connectors**. Source: [claude.com/docs/connectors/custom/remote-mcp](https://claude.com/docs/connectors/custom/remote-mcp).

**ChatGPT** (web, developer mode): open ChatGPT **Plugins**, select **+**, **Add custom MCP server**, give it a name, paste the `/mcp` URL as the Server URL, set authentication to **No authentication**, accept the risk warning and **Create as a plugin**, then install it before using it in a conversation. ChatGPT supports SSE and streaming HTTP. Source: [developers.openai.com/api/docs/guides/developer-mode](https://developers.openai.com/api/docs/guides/developer-mode). Workspace admins may have to allow developer mode first.

## Develop

```sh
npm ci --prefix hosted
npm run test:hosted                 # vitest, calls the Worker's fetch handler directly
node hosted/scripts/smoke.mjs <url> # checks a deployed copy end to end (the deploy workflow runs it)
node hosted/scripts/try-live.mjs <url> out  # tries every tool like a web chat, prints each look from its share link and reads the PDFs back (needs Chrome and npm run build:engine; Actions > Try the hosted server runs it)
npm run build                       # the website (build/) that Pages serves
npm run build:forward:worker        # the forwarding pages the Worker serves on its own address (build-forward-worker/); needed before dev, check and deploy
npm run dev --prefix hosted         # wrangler dev: the Worker in local workerd at http://localhost:8787
npm run check --prefix hosted       # wrangler deploy --dry-run --outdir dist: bundles, deploys nothing
# the whole site locally, with a live session through the function (two terminals):
#   cd hosted && npx wrangler dev --var SITE_ORIGIN:http://localhost:8788 --var ALLOWED_ORIGINS:http://localhost:8788
#   cd pages && ../hosted/node_modules/.bin/wrangler pages dev ../build --service MCP=shortlist-resume-mcp --port 8788
#   node hosted/scripts/smoke.mjs http://localhost:8788 && node hosted/scripts/try-session.mjs http://localhost:8788
```

`hosted/` has its own `package.json` and lockfile, so the root install doesn't pull in wrangler.

## Deploy

`.github/workflows/deploy.yml` runs on every push to `main` and on demand. In order, stopping at the first failure: wait for CI on the commit, build once, create the Pages project `gleamcv` if it is missing, deploy this Worker (still serving the app on its own address), deploy Pages, check `https://gleamcv.pages.dev` from outside (`scripts/smoke.mjs`, `scripts/try-session.mjs`), and only then switch the Worker's own address to its forwarding pages. A failure after the Worker went out puts the previous Pages deployment and Worker version back. Without the two secrets the Cloudflare steps print a notice and skip. `docs/release-0.2.0.md` has the first-time set-up.

1. A Cloudflare account (free plan is enough). If it has never used Workers, open **Workers & Pages** once and pick the account's `workers.dev` subdomain: in CI, Wrangler won't create one and the first deploy fails with "You need to register a workers.dev subdomain before publishing to workers.dev".
2. An account API token with **Account > Workers Scripts > Edit** and **Account > Cloudflare Pages > Edit** on that account, and nothing else (no zone or DNS permission: there are no routes and no custom domain). The Pages permission covers creating the project, deploying and rolling back a production deployment. With Cloudflare's newer Workers roles, the first deploy (which creates the Worker) needs **Admin** at the Workers product scope, and later deploys need **Editor** on this Worker.
3. Repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` (Settings > Secrets and variables > Actions).
4. Push, or run the workflow by hand. The site is `https://gleamcv.pages.dev/`, the server `https://gleamcv.pages.dev/mcp`.

The Pages project name is global to Cloudflare: if `gleamcv` is taken, the project gets another address and the workflow stops before deploying to it.

Sources: [GitHub Actions for Workers](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/), [Workers roles and permissions](https://developers.cloudflare.com/workers/authorization/), [Pages functions bindings](https://developers.cloudflare.com/pages/functions/bindings/), [Pages routing (_routes.json)](https://developers.cloudflare.com/pages/functions/routing/), [Pages headers](https://developers.cloudflare.com/pages/configuration/headers/), [Pages serving rules](https://developers.cloudflare.com/pages/configuration/serving-pages/), [API token permissions](https://developers.cloudflare.com/fundamentals/api/reference/permissions/), [Workers limits](https://developers.cloudflare.com/workers/platform/limits/).

## Headers, unknown paths and limits

- `app/public/_headers` sets the site's security headers on Pages (static files only; at most 100 rules and 2000 characters a line) and removes the `Access-Control-Allow-Origin: *` that Pages adds to static files; `src/index.js` sets headers on the Worker's own answers. The policy allows no inline scripts. `vite.config.js` also copies it into a meta tag.
- Pages shows `/welcome/privacy.html` at `/welcome/privacy` (it redirects `.html` addresses to the plain one); the sitemap and canonical links use the plain form.
- Unknown addresses get `404.html` and status 404: on Pages because the build has a top-level `404.html`, which switches off Pages' single-page fallback (without it Pages would answer every unknown address with the editor and a 200); on the Worker's own address with `not_found_handling: "404-page"`. `/mcp`, `/mcp/`, `/api/*` and `/.well-known/*` run the Worker first. For ChatGPT's domain check, set the `OPENAI_APPS_CHALLENGE` variable to the token it gives; the Worker serves it at `/.well-known/openai-apps-challenge`.
- When a Durable Object call fails (a free-plan limit), the API answers 503 and the tools return "busy right now" text.
