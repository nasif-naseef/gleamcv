# Shortlist for Claude: the plugin

Install it with `/plugin install shortlist --marketplace nasif-naseef/shortlist-resume`.

This folder is what Claude Code installs. Keep it lean: only what the plugin needs at run time goes here.

- `.claude-plugin/plugin.json`: the manifest.
- `.codex-plugin/plugin.json`: the same plugin for Codex.
- `.mcp.json`: the `shortlist` MCP server (`npx -y shortlist-resume mcp`, the [npm package](https://www.npmjs.com/package/shortlist-resume)). It also offers prompts (`build_resume`, `review_resume`, `tailor_resume`, `cover_letter`) and the file format as a resource, for apps without skills such as Claude Desktop.
- `skills/<name>/SKILL.md`: one folder per skill.
- `agents/`: the `recruiter` reviewer.
- `evals/`: test cases for the skills.

Website: https://nasif-naseef.github.io/shortlist-resume/ · Source: https://github.com/nasif-naseef/shortlist-resume

The web app is in `../app/`. The marketplace that lists this plugin is `../.claude-plugin/marketplace.json`. See `../docs/plans/2026-12-07-plugin-brainstorm.md` for the design.
