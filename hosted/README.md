# Shortlist MCP server, hosted

A remote [MCP](https://modelcontextprotocol.io) server for Shortlist, so web chats (claude.ai, ChatGPT) can use it as a connector with nothing installed. It runs on Cloudflare Workers (free plan) as `shortlist-resume-mcp`.

- **Endpoint:** `https://shortlist-resume-mcp.<your-workers-subdomain>.workers.dev/mcp` (Streamable HTTP, POST, JSON responses, no session, no sign-in).
- **The website, on the same address:** `/` is the Shortlist editor (the app's `build/`, served as Workers static assets), `/welcome/` the landing page. Share links from this server open here.
- **`GET /mcp` in a browser:** a short text page saying what this is, with the endpoint.

The GitHub Pages site (`https://nasif-naseef.github.io/shortlist-resume/`) stays as it is: resumes are saved in each address's own browser storage, so moving people from one to the other would hide what they saved. The npm package and the claude.ai skill still link there.

The local server (`npx shortlist-resume mcp`, in `engine/`) stays the full one: it reads and writes files, prints PDFs and keeps a workspace. This one is for chats that have no files and no shell.

## Privacy: it stores nothing

- No KV, D1, R2, Durable Objects or other storage binding; no accounts; no sign-in. The website's files are static assets; the editor keeps resumes in the visitor's browser, as on GitHub Pages.
- Two guards on `/mcp` (`src/guard.js`): a request whose `Origin` header is another website's is refused (403); chat apps call from their servers and send none, and `https://claude.ai`, `https://chatgpt.com`, the server's own address and localhost tools are let through (add more in the `ALLOWED_ORIGINS` variable, comma-separated). Each caller's IP address may make 300 calls a minute in each Cloudflare location (the `MCP_LIMITER` rate-limit binding); the address is used for the count only and kept nowhere. Over the limit: 429 with `Retry-After: 60`.
- Each request gets a fresh MCP server, which answers and is dropped. Nothing is kept between requests.
- The code logs nothing, and Workers observability (request logs and traces) is off in `wrangler.jsonc`. Cloudflare itself still sees the traffic it carries, as for any site behind it.
- The chat keeps the resume in the conversation and sends it with each tool call.
- `share_link` puts the resume in the link's `#r=` fragment. Browsers don't send the fragment to servers, so the Shortlist website never receives it, but **anyone with the link can read the whole resume**.

## Tools

Only tools that work on the JSON the chat passes in:

| Tool | What it does |
| --- | --- |
| `resume_format` | The resume format: every field and allowed value |
| `example_resume` | A complete example for student, professional or developer |
| `validate_resume` | What the app would drop or change in a resume |
| `match_job_ad` | Which of a job ad's terms the resume has |
| `list_templates` | The templates and worlds |
| `deal_styles`, `apply_style` | Style ideas from a seed, and putting one on the resume |
| `export_resume` | Plain text (for application forms) or JSON Resume |
| `share_link` | A link that opens the resume on the Shortlist website, to edit and print |

Also the prompts `build_resume`, `review_resume`, `tailor_resume`, `cover_letter`, and the resource `shortlist://format`.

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
npm run build                       # the website the Worker serves (build/); needed before dev, check and deploy
npm run dev --prefix hosted         # wrangler dev: the Worker in local workerd at http://localhost:8787
npm run check --prefix hosted       # wrangler deploy --dry-run --outdir dist: bundles, deploys nothing
```

`hosted/` has its own `package.json` and lockfile, so the root install doesn't pull in wrangler.

## Deploy

`.github/workflows/deploy-hosted.yml` builds the app (`npm run build`, for the website) and deploys on every push to `main`, and on demand (workflow_dispatch). It uses `cloudflare/wrangler-action@v4` with two repository secrets; without them the job prints a notice and skips.

1. A Cloudflare account (free plan is enough). If it has never used Workers, open **Workers & Pages** once and pick the account's `workers.dev` subdomain: in CI, Wrangler won't create one and the first deploy fails with "You need to register a workers.dev subdomain before publishing to workers.dev".
2. An account API token for Workers: the **Edit Cloudflare Workers** template works; the minimum is **Account > Workers Scripts > Edit** on that account (no zone permission is needed, since there are no routes). With Cloudflare's newer Workers roles, the first deploy (which creates the Worker) needs **Admin** at the Workers product scope, and later deploys need **Editor** on this Worker.
3. Repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` (Settings > Secrets and variables > Actions).
4. Push, or run the workflow by hand. The URL is `https://shortlist-resume-mcp.<subdomain>.workers.dev/mcp`.

Sources: [GitHub Actions for Workers](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/), [Workers roles and permissions](https://developers.cloudflare.com/workers/authorization/), [workers.dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/), [API token permissions](https://developers.cloudflare.com/fundamentals/api/reference/permissions/), [Workers limits](https://developers.cloudflare.com/workers/platform/limits/).
