# Keeping the old GitHub Pages address after the repository is renamed

The old address is `https://nasif-naseef.github.io/shortlist-resume/`. People bookmarked it, shared links on it (`#r=...`) and saved resumes in their browsers under it. It must keep forwarding to `https://gleamcv.pages.dev/` and carrying saved resumes (`app/forward/`, `app/src/move.js`).

## The problem

GitHub names a project site after its repository: the repository `shortlist-resume` is served at `/shortlist-resume/`. GitHub's documentation on renaming a repository says that everything is redirected "with the exception of project site URLs", and recommends a custom domain to keep a site's address. So when the repository becomes `gleamcv`, `/shortlist-resume/` stops answering and the site moves to `/gleamcv/`. Browser storage belongs to the address, so people whose resumes are only there would lose the way to carry them over.

## The way chosen

A user site: a repository named exactly `nasif-naseef.github.io` is served at the root of `https://nasif-naseef.github.io/`, and a folder in it named `shortlist-resume` is served at `/shortlist-resume/`. That gives the same address, the forwarder as ordinary files, and no second repository named `shortlist-resume` (which would also take over the old repository's web and git redirects). Before the rename both the project site and the user site's folder claim `/shortlist-resume/`. Both hold the same forwarder, so it does not matter to a visitor which of them GitHub answers from; after the rename only the folder is left. (GitHub's documentation does not say which wins, which is why the forwarder is published to the user site first and checked in step 8.)

Why not the alternatives:
- A new repository called `shortlist-resume`, created after the rename: it works for Pages, but creating a repository with the old name breaks GitHub's redirect from `github.com/nasif-naseef/shortlist-resume` to the renamed repository (links to issues, releases and clones would land on the stub).
- A custom domain: the cleanest in general, but the address people already hold is the github.io one, and a domain costs money and is a new thing to keep alive.

`scripts/old-pages-site.js` lays out exactly what that repository holds (`npm run build:forward` first): the forwarding pages in `shortlist-resume/`, the forwarder's `404.html` at the root (GitHub answers every unknown address with the root `404.html`, so an old deep link such as `/shortlist-resume/welcome/privacy.html` still reaches the forwarder), a small `index.html` and `.nojekyll`. The deploy workflow does the same on every deploy once `FORWARDER_REPO` is set (below). `app/src/oldPagesSite.test.js` guards the layout.

## Steps, in this order

Owner steps need the owner's GitHub login; the agent can do the rest when asked. Nothing here has been done yet.

1. **Owner: check the name is free.** `https://github.com/nasif-naseef/nasif-naseef.github.io` currently redirects to a repository that was renamed to `Simple-Website`. Creating a repository with that exact name is allowed and ends that redirect, and `https://nasif-naseef.github.io/` then serves the new repository's files. If anything still depends on the old redirect or on `/Simple-Website/`, decide that first: that project site keeps its own address.
2. **Owner: create the repository** `nasif-naseef/nasif-naseef.github.io` (public, empty, with a README so it has a default branch `main`).
3. **Owner: turn on Pages for it.** Settings > Pages > Build and deployment > Source: Deploy from a branch > `main` / `/ (root)`.
4. **Agent: fill it.** Run `npm run build:forward && node scripts/old-pages-site.js out`, copy the contents of `out/` into the new repository, and push to `main`. Use the forwarder built from `main` after the release's merge (so it is the final one). Do not rename anything yet. Wait for its Pages build.
5. **Check what can be checked before the rename.** The root page `https://nasif-naseef.github.io/` must now answer with the small GleamCV page. Run `node scripts/try-forward.mjs` (it stands in for all three addresses). `/shortlist-resume/` still answers from the project site, which is fine: it is the same forwarder.
6. **Owner: rename the repository** `shortlist-resume` to `gleamcv` (Settings > General > Repository name) before the release is published (`docs/release-0.2.0.md`, step 8). GitHub redirects the repository's web and git addresses. Its own Pages site moves to `/gleamcv/` and stops forwarding.
7. **Owner: create a token, after the rename.** A fine-grained personal access token, resource owner `nasif-naseef`, only the repository `nasif-naseef.github.io`, permission Contents: Read and write, expiry one year. Store it in the gleamcv repository: Settings > Secrets and variables > Actions > Secrets > `FORWARDER_TOKEN`. In Variables, add `FORWARDER_REPO` = `nasif-naseef/nasif-naseef.github.io`. Not before: until the rename, the project site is what serves `/shortlist-resume/`, so the deploy must keep publishing to `gh-pages`. From now on `.github/workflows/deploy.yml` publishes the forwarder there instead of to `gh-pages`.
8. **Check the old address.** After a few minutes, `https://nasif-naseef.github.io/shortlist-resume/` must show "Shortlist is now GleamCV" and forward, and so must `.../shortlist-resume/welcome/privacy.html` and a share link (`.../shortlist-resume/#r=...`). `node hosted/scripts/try-move.mjs https://nasif-naseef.github.io/shortlist-resume/ https://gleamcv.pages.dev/ out` does it in Chrome.
9. **Owner: switch off the renamed repository's own Pages site** (Settings > Pages > Unpublish site, and delete the `gh-pages` branch). It would otherwise keep serving the forwarder's files at `/gleamcv/` with a broken base path.
10. **Later, never needed to remove:** keep the user site as long as anyone may hold an old link. Renew the token each year (its expiry shows in the token's page); an expired token makes the forwarder step of the deploy fail, and the forwarder already published keeps working.

## Going back

Before step 6 (the rename) there is nothing to undo: the deploy still publishes to `gh-pages`. After it: rename the repository back to `shortlist-resume` (its project site returns to `/shortlist-resume/`), remove the variable `FORWARDER_REPO` so the deploy publishes to `gh-pages` again, and run the deploy workflow. The user site repository can stay or be deleted.
