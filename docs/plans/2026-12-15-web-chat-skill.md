# Shortlist in web chats, with no server (2026-12-15)

Goal: people who use Claude, Gemini or ChatGPT in the browser or the phone app can get the same help as the plugin, and end up in the Shortlist editor, without an MCP server. A hosted server is against PRODUCT.md's local-first principle (see the 2026-12-15 improvement ideas, "left out on purpose"), so the chat does the writing and the resume travels to the site in a share link.

## What was built

- `web/skills/shortlist-resume/`: one skill for claude.ai's skill upload. `SKILL.md` carries the plugin skills' rules (never invent facts, ask before changing words, one question at a time) and short versions of their workflows: build, import, review, tailor, bullets, translate, cover letter. `scripts/share_link.py` makes the link.
- `scripts/build-web-skill.js` (`npm run build:web-skill`): writes `build/shortlist-resume-skill.zip` with the format guide and the example files generated from the engine, then checks the zip (`--check` alone checks an existing one). CI builds and checks it in the engine job, and `python3 -m zipfile -t` tests it with a second, independent zip reader.
- `web/gem-instructions.md`: the same rules for a Gemini Gem or a custom GPT, with an inline file skeleton and the Open file route.

## Decisions

- **One web skill, not the eleven plugin skills.** The plugin skills call MCP tools and the CLI (validate, pages, render, workspace) that don't exist in a web chat; copying them would send the model after tools it lacks. A single skill whose workflows are short sections keeps under one trigger and one upload. The plugin skills stay the source for their rules; the web skill restates them in its own words.
- **The link is made by Python, not by the model.** The encoding is `"1" + base64url(deflate-raw(UTF-8 JSON))`, the same as `app/src/resume/share.js`. A model can't compress in its head, and a hand-written base64 link would break silently. Code execution is on wherever claude.ai skills run, and the script uses only `zlib`, `json` and `base64`, so it needs no install or network. `json.dumps(ensure_ascii=False, separators=(",", ":"))` writes byte for byte what `JSON.stringify` writes; the test proves it with plain (`0`) links, which must equal the app's own encoder's output exactly.
- **Tested against the real decoder.** `app/src/resume/share.python.test.js` runs the script with `python3` and opens its links with the app's `decodeShare`: deflated and plain, accents, CJK, Greek, emoji, a line separator, quotes and tabs, a bare resume and a backup, photo off by default and on when asked, the 8,000-character warning. It runs in Node's environment (not jsdom), and skips only on a machine without python3 outside CI.
- **The format guide is generated into the zip, not committed.** It comes from `engine/lib/format.js` at build time, so it can't drift from the app's model. The price: building the zip needs `npm run build:engine` first, which `build:web-skill` runs.
- **Fallback is the file, never a hand-made link.** Without code execution (or when the script fails) the skill gives the JSON and the steps for the resume switcher's Open file. The Gem and GPT instructions assume no code execution at all and use only that route.
- **Upload rules checked, with the stricter limit where sources differ.** claude.ai's help page allows 200 characters of description; the API docs allow 1,024. The check uses 200, keeps name and description to plain ASCII (the help page lists invalid characters as a common upload failure without saying which), and keeps the zip under 1 MB because no size limit is published. Sources are in `web/README.md`.
- **Photo off in links**, as in the editor: a photo is most of a link's length.
- **Release:** the zip is not attached to releases by this change; `.github/workflows/release.yml` belongs to another branch. The command and path to attach are `npm run build:web-skill` and `build/shortlist-resume-skill.zip`.

## Not checked

- The upload itself in claude.ai (needs an account in a browser). The layout follows the help pages cited in `web/README.md`.
- Opening a generated link in a real browser: no Chromium could be downloaded in the build session. The decode path is the app's own `decodeShare`, which the read-only view uses.
