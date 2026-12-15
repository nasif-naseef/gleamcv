# Shortlist for Claude: the plugin

Install it with `/plugin install shortlist --marketplace nasif-naseef/shortlist-resume`.

This folder is what Claude Code installs. Keep it lean: only what the plugin needs at run time goes here.

- `.claude-plugin/plugin.json`: the manifest.
- `skills/<name>/SKILL.md`: one folder per skill (coming in the next steps).
- `agents/`: the `recruiter` and `ats-parser` reviewers (coming).

The web app is in `../app/`. The marketplace that lists this plugin is `../.claude-plugin/marketplace.json`. See `../docs/plans/2026-12-07-plugin-brainstorm.md` for the design.
