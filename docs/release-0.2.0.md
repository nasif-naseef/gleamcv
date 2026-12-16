# Release day: GleamCV 0.2.0

Shortlist becomes GleamCV: a new home (`https://gleamcv.pages.dev`), a new npm package (`gleamcv`), a renamed repository (`nasif-naseef/gleamcv`), and the old addresses and the old package forwarding or marked as moved. Nothing in this file has been done yet. Each step says who does it, how to check it, and how to go back. "Owner" means someone with the GitHub, Cloudflare and npm logins; "agent" means the coding agent, on the owner's go-ahead for that step.

Order matters. The repository is renamed before the npm release (npm's provenance check compares `repository.url` in `engine/package.json`, which now names `nasif-naseef/gleamcv`, with the repository that runs the workflow), and the GitHub Pages forwarder must be in place before the rename (GitHub does not redirect project sites).

## What is in the change

- The home moves from the Worker's address to the free Pages address. The Pages project serves the app's build as static files; only `/mcp`, `/mcp/*`, `/api/*` and `/.well-known/*` run code, which hands the request (WebSockets included) to the existing Worker `shortlist-resume-mcp` through a service binding. The Worker keeps the Durable Object, the limits and the checks (`hosted/README.md`, "How a request gets to the Worker").
- The Worker's own address keeps `/mcp` and `/api` for connectors already set up there, and now serves forwarding pages for everything else.
- The old GitHub Pages address forwards too. Saved resumes at either old address are carried over by the tested move (`app/src/move.js`), and someone who moved once already reaches the newest home in one step, with no doubles.
- Storage keys, backup files, share links, history folders in a resume folder, the old environment settings and the `shortlist-resume` command keep working (`app/src/rename.test.js` lists every use of the old name).

## 0. What was checked before this day

Local checks: `npm test`, `npm run build`, `npm run test:engine`, `npm run test:hosted`. In Chrome with local stand-ins for the three addresses, `node scripts/try-forward.mjs` (47 checks: a new visitor, saved resumes at each old address, both at once in both orders, a share link at each, scripts off, no referrer, the installed offline copy at each old address, and the home's 404). With `wrangler pages dev` and the Worker running locally, `hosted/scripts/smoke.mjs` and `try-session.mjs` against the Pages address (a live session through the function, WebSocket included). Not checked, because they need the real accounts: the real Cloudflare Pages behaviour of `_headers` on `404.html`, the real `cf-connecting-ip` through the service binding (the function also sends a copy), npm provenance for a first publish, and GitHub's choice between a project site and a user site's folder.

## 1. Accounts and settings (owner)

1. Cloudflare: edit the API token behind `CLOUDFLARE_API_TOKEN` so it has **Account > Workers Scripts > Edit** and **Account > Cloudflare Pages > Edit**, nothing else. (Workers alone cannot create or deploy a Pages project.) Check: Cloudflare dashboard > My Profile > API Tokens > the token > its permissions list those two.
2. Cloudflare: check the name is free. `https://gleamcv.pages.dev` must not answer (no site). If another account owns it, the deploy stops before deploying (it checks the project's address) and the plan needs another name: tell the agent.
3. npm: a token that can publish `gleamcv` (it does not exist yet, so trusted publishing cannot be set up for it before its first publish) and deprecate `shortlist-resume`: npmjs.com > Access Tokens > Granular token, packages and scopes: read and write, all packages, expiry 90 days. Store it as the repository secret `NPM_TOKEN`. Check: Settings > Secrets and variables > Actions lists it. After the first publish, the owner may add `release.yml` as a trusted publisher on the `gleamcv` package's settings and delete the token.
4. Check `npm view gleamcv` says 404 (the name is free; the owner decided on it).

Go back: nothing is changed yet beyond tokens; revoke what is not needed.

## 2. Last checks on the branch (agent)

`npm ci && npm test && npm run build && npm run build:forward && npm run build:forward:worker && npm run test:engine && npm run test:hosted`, then `node scripts/try-forward.mjs` (needs Chrome and openssl; set `TMPDIR` to a short path). Open a pull request into `main`; CI (`.github/workflows/ci.yml`) must be green. Check: all four CI jobs pass. Go back: nothing to undo.

The summary at the top of `CHANGELOG.md`'s `## 0.2.0` section is the GitHub release's text; if the release happens on another day, change the date in its heading.

## 3. Prepare the user site for the old GitHub Pages address (owner, then agent)

Follow steps 1 to 5 of `docs/old-pages-address/README.md`: the owner creates the repository `nasif-naseef/nasif-naseef.github.io` and turns on Pages; the agent fills it after step 4 of this file (so it holds the final forwarder). Do not rename anything yet. Check: `https://nasif-naseef.github.io/` shows the small GleamCV page. Go back: delete that repository.

## 4. Merge (owner approves, agent merges)

Merging to `main` starts `.github/workflows/deploy.yml`, which does, in order and stopping at the first failure: wait for CI on the commit; build once; deploy the Worker (still serving the app on its own address); create the Pages project `gleamcv` if missing; deploy Pages; check `https://gleamcv.pages.dev` from outside (`smoke.mjs`, `try-session.mjs`); only then switch the Worker's own address to its forwarding pages and check it (`smoke.mjs --old`); only then publish the GitHub Pages forwarder to `gh-pages` and check it. Leave the repository variable `FORWARDER_REPO` unset at this point: until the rename, the project site serves `/shortlist-resume/` from `gh-pages`.

Check: the workflow run is green. Go back: a failed check puts the previous Pages deployment and Worker version back by itself (the run says so). By hand: run the workflow ("Run workflow", `commit` = an older commit that passed CI); or in Cloudflare, Workers & Pages > `gleamcv` > Deployments > the older one > Rollback; and `npx wrangler rollback` in `hosted/` for the Worker.

First-deploy window: between switching the Worker's own address to its forwarding pages and the last job publishing the new GitHub Pages forwarder, an old 0.1.x forwarder on GitHub Pages still sends the move to the Worker address, which drops it. A visitor in those minutes keeps their resumes at GitHub Pages and is offered them again on the next visit; nothing is lost.

If the run stops at "Create the Pages project" with the name taken, nothing was deployed to Pages; the old addresses still serve (the Worker serves the app on its own address until the last steps).

## 5. Check the live site from outside (agent)

- `node hosted/scripts/smoke.mjs https://gleamcv.pages.dev` and `node hosted/scripts/try-session.mjs https://gleamcv.pages.dev`.
- `node hosted/scripts/smoke.mjs https://shortlist-resume-mcp.shortlist-resume.workers.dev --old`.
- `node hosted/scripts/try-move.mjs https://nasif-naseef.github.io/shortlist-resume/ https://gleamcv.pages.dev/ out` and `node hosted/scripts/try-connect.mjs https://gleamcv.pages.dev out` (Chrome: a new visitor, a saved resume carried over, "Connect your AI" with a real MCP client). Or Actions > Try the hosted server with the home address.
- Rate limit per caller: from one machine call `/mcp` 301 times within a minute: the last answers 429. From another network the same minute, a call still answers 200. If everyone shares one limit, the function's `x-gleamcv-client-ip` copy is not reaching the Worker: tell the agent.
- By eye, in a browser on `https://gleamcv.pages.dev/`: the editor, `/welcome/`, `/welcome/privacy` (Pages shows `.html` addresses without `.html`), a made-up address (a plain 404 page, not the editor), and in the developer tools the response headers of `/` (Content-Security-Policy present, no `access-control-allow-origin`).
- The ChatGPT domain check, if the owner uses it: the token must be set as the Worker variable `OPENAI_APPS_CHALLENGE` (Workers & Pages > `shortlist-resume-mcp` > Settings > Variables) and read from `https://gleamcv.pages.dev/.well-known/openai-apps-challenge`; ChatGPT gives a token per address, so the old one does not carry over.

Go back: step 4's go-back.

## 6. Fill the user site with the final forwarder (agent)

Step 4 of `docs/old-pages-address/README.md`, now from the merged `main`. Check: its files are on `nasif-naseef.github.io` (the root page answers).

## 7. Tell people connected to the old address (owner, optional)

Connectors set up at `https://shortlist-resume-mcp.shortlist-resume.workers.dev/mcp` keep working and hand out share links to the new home. New instructions (README, the claude.ai skill, the Gem) name `https://gleamcv.pages.dev/mcp`.

## 8. Rename the repository (owner)

Settings > General > Repository name: `shortlist-resume` to `gleamcv`. GitHub redirects the repository's web and git addresses; it does not redirect its Pages site, which is why step 6 comes first. Then, in order:

1. Agent: update the local remote (`git remote set-url origin https://github.com/nasif-naseef/gleamcv.git`).
2. Owner: create the `FORWARDER_TOKEN` secret and the `FORWARDER_REPO` variable (`docs/old-pages-address/README.md`, step 7).
3. Agent: check the old address (`docs/old-pages-address/README.md`, step 8): `https://nasif-naseef.github.io/shortlist-resume/`, `.../welcome/privacy.html` and a share link forward to `https://gleamcv.pages.dev/`. Allow a few minutes for GitHub.
4. Owner: unpublish the renamed repository's own Pages site and delete its `gh-pages` branch (step 9 there).
5. Agent: run the deploy workflow once by hand; its last job must now publish to the user site (the log says "The forwarder is already up to date" or pushes a commit there).

Check: `https://github.com/nasif-naseef/shortlist-resume` redirects to `gleamcv`; the old Pages address forwards. Go back: rename it back (`docs/old-pages-address/README.md`, "Going back").

## 9. Release (agent runs it on the owner's go-ahead)

Actions > Release gleamcv > Run workflow > version `0.2.0` (it must equal `engine/package.json`; `workflow_dispatch` creates the tag `gleamcv-v0.2.0`). It: checks the version, builds the notes from `CHANGELOG.md` (it stops if the `## 0.2.0` section has no summary), runs the tests, runs `npm publish --workspace engine --provenance --access public` (skipped if the version is on npm), builds `gleamcv.mcpb` and `gleamcv-skill.zip`, creates the GitHub release with both, and, as a last step that cannot fail the release (`continue-on-error`), runs `npm deprecate "shortlist-resume@*"` with a message pointing to `gleamcv`.

Check:
- `npm view gleamcv version` says `0.2.0`; `npx -y gleamcv --version` and `npx -y -p gleamcv shortlist-resume --version` both print it.
- `https://github.com/nasif-naseef/gleamcv/releases/tag/gleamcv-v0.2.0` has the notes, `gleamcv.mcpb` and `gleamcv-skill.zip`.
- `npm view shortlist-resume deprecated` shows the message. If that step failed or `NPM_TOKEN` was missing, run by hand (owner, logged in to npm): `npm deprecate "shortlist-resume@*" "GleamCV was called Shortlist before 0.2.0. This package moved to gleamcv: npm install gleamcv. The command shortlist-resume still works there."`

Go back: npm does not allow re-publishing a version. Within 72 hours `npm unpublish gleamcv@0.2.0` is possible only if nothing depends on it; otherwise publish `0.2.1`. The old package stays installable either way: undo the deprecation with `npm deprecate "shortlist-resume@*" ""`. A bad GitHub release can be deleted and the workflow run again (it reuses the tag only on the same commit).

## 10. MCP registry and other listings (owner, one command each)

- MCP registry: from `engine/`, `mcp-publisher login github && mcp-publisher publish`. The server name `io.github.nasif-naseef/gleamcv` and the package `gleamcv` need not match by name: the registry checks that `mcpName` in the package equals the server name, and the GitHub login owns the `io.github.nasif-naseef/` namespace (modelcontextprotocol.io/registry/package-types). Check: the registry's search shows `gleamcv` at 0.2.0. Go back: publish the next version; a registry entry can be marked deleted with `mcp-publisher`.
- claude.ai skill and the Gem: upload `gleamcv-skill.zip` from the release, and replace the Gem's instructions with `web/gem-instructions.md`. Check: asking for a share link gives an address on `gleamcv.pages.dev`. Go back: upload the 0.1.2 zip from the old release (old share links still forward).
- Plugin: people install with `/plugin marketplace add nasif-naseef/gleamcv` and `/plugin install gleamcv@gleamcv`. Installed copies of the old plugin keep working: they pin the old npm package. Nothing to do.

## 11. Afterwards (agent)

- The hourly health check (`health.yml`) is green on the new addresses (Actions > Health check > Run workflow once). It opens an issue if the Pages site, the Worker's address or the old addresses stop answering.
- Remove the scratch folders and local servers used for the checks.
- Keep: the Worker's name (`shortlist-resume-mcp`), the old Pages folder name, the storage keys and the backup id. Each is a contract, listed in one comment in `app/src/resume/library.js` and in `app/src/rename.test.js`.
