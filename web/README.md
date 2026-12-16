# Shortlist in web chats (no sign-in)

For people who use Claude, Gemini or ChatGPT in the browser or the phone app, where Shortlist's MCP server and plugin skills don't run. The assistant writes the resume in Shortlist's own file format and hands it to the Shortlist site (https://nasif-naseef.github.io/shortlist-resume/). Nothing is uploaded to a Shortlist server unless you start a live AI session in the editor.

- `skills/shortlist-resume/`: the skill for claude.ai. `SKILL.md` holds the rules (never invent facts, ask before changing their words) and the workflows (build, import, review, tailor, bullets, translate, cover letter). `scripts/share_link.py` turns the resume file into a share link (`…/shortlist-resume/#r=…`) with the app's exact encoding, using only Python's standard library. The built zip adds `references/format.md` (the file format guide, generated from the engine) and `references/examples/` (one example per mode).
- `gem-instructions.md`: instructions for a Gemini Gem, a custom GPT or a ChatGPT project. No code execution assumed: the assistant gives the resume as JSON and the person opens it with **Open file**.

## Build the skill zip

```
npm run build:web-skill     # builds the engine, then writes build/shortlist-resume-skill.zip
npm run check:web-skill     # checks an existing zip: one folder at the root, frontmatter, required files
```

The zip is `build/shortlist-resume-skill.zip`, with a single `shortlist-resume/` folder at its root. CI builds and checks it on every push. The link builder is tested against the app's own decoder in `app/src/resume/share.python.test.js` (compressed and plain links, non-ASCII text, photo on and off).

## Upload it to claude.ai

1. Turn on code execution: **Settings > Capabilities** ("Code execution and file creation", or "Create and edit files" in the newer layout). On Team and Enterprise an owner turns it on for the organization.
2. Go to **Plugins** in the sidebar (claude.ai/plugins), click **Add**, choose **Upload plugin**, and pick `shortlist-resume-skill.zip`. If your sidebar still shows **Customize**: **Customize > Skills**, **+**, **Create skill**, **Upload a skill**.
3. Make sure the skill is switched on in your skills list, then ask for help with a resume in any chat.

The skill ends by running `python3 scripts/share_link.py resume.json --json` and giving a link that opens the resume read-only on the site, with **Print / PDF** and **Make a copy to edit**. Links over 8,000 characters (usually only with a photo) get the file as well. If code execution is off or the script fails, it gives the JSON and the **Open file** steps instead, the same route the Gem instructions use.

### The upload rules the check enforces

`scripts/build-web-skill.js` refuses a zip that breaks these. Read 2026-12-15:

- `SKILL.md` starts with YAML frontmatter holding `name` and `description`. `name`: at most 64 characters, lowercase letters, digits and hyphens, no XML tags, not containing "anthropic" or "claude" ([Agent Skills overview](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview)). `description`: what the skill does and when to use it, at most 200 characters on claude.ai ([How to create custom skills](https://support.claude.com/en/articles/12512198-how-to-create-custom-skills); the API allows 1,024, so the stricter limit wins).
- The zip holds the skill folder at its root, not loose files, and the folder name matches the skill's name ([How to create custom skills](https://support.claude.com/en/articles/12512198-how-to-create-custom-skills)).
- Uploads need code execution on, on Free, Pro, Max, Ultra, Team and Enterprise plans; zips over the size limit fail, and invalid characters in the name or description are a common upload error ([Use skills in Claude](https://support.claude.com/en/articles/12512180-use-skills-in-claude)). Neither page states the size limit, so the check keeps the zip under 1 MB (it is about 15 KB) and the name and description to plain ASCII.
- That support article spells the file `skill.md`; the Agent Skills docs and Anthropic's own skills use `SKILL.md`, which is what this skill uses.
- Network access for skills on claude.ai depends on user and admin settings ([Agent Skills overview](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview)). The link builder needs none.

## Gemini Gem or custom GPT

1. Gemini: **Settings > Gems > New Gem** ([Get started with Gems](https://support.google.com/gemini/answer/15235603)). ChatGPT: a custom GPT's or a project's instructions.
2. Paste the text under the line in `gem-instructions.md` into the instructions.
3. Optional: add `references/format.md` from the zip (or the output of `npx -y shortlist-resume format`) as a knowledge file, for the full list of fields, templates and colours.

The person saves the JSON as `resume.json`, opens the site, clicks the resume name at the top, then **Open file**. It opens as a new resume; nothing they already have is overwritten.
