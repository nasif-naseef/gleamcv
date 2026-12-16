# Shortlist for Claude

Write, tailor and check your resume with Claude, then print it as a real PDF that applicant tracking systems can read.

Your resume is a plain JSON file in your project folder. Ask Claude to:

- build a resume from scratch, or import one from a PDF or JSON Resume
- critique it and sharpen weak bullet points
- tailor a copy to a job ad and see which terms it lacks
- fit it to one or two pages without changing the words
- print the PDF, read it back as a tracking system would, and fix what's off
- write a matching cover letter, or translate the resume
- track your applications, interviews and follow-ups

Your files stay on your machine and the tool sends nothing anywhere itself. There's no account and no AI inside the tool: the work is done by the Claude you already use, which reads the parts of your resume you ask it about, and the bundled `shortlist-resume` server runs locally. Printing needs Google Chrome or Chromium; run `npx shortlist-resume doctor` to check.

Prefer a browser? The same editor is at https://nasif-naseef.github.io/shortlist-resume/. When Claude edits a resume and opens it there, each change is listed with Keep or Undo.

Install in Claude Code: `/plugin install shortlist --marketplace nasif-naseef/shortlist-resume`

Source and issues: https://github.com/nasif-naseef/shortlist-resume (MIT)

## For contributors

This folder is what Claude Code installs. Keep it lean: only what the plugin needs at run time goes here.

- `.claude-plugin/plugin.json`: the manifest.
- `.codex-plugin/plugin.json`: the same plugin for Codex.
- `.mcp.json`: the `shortlist` MCP server (`npx -y shortlist-resume mcp`, the [npm package](https://www.npmjs.com/package/shortlist-resume)). It also offers prompts (`build_resume`, `review_resume`, `tailor_resume`, `cover_letter`) and the file format as a resource, for apps without skills such as Claude Desktop.
- `skills/<name>/SKILL.md`: one folder per skill.
- `agents/`: the `recruiter` reviewer.
- `evals/`: test cases for the skills.

The web app is in `../app/`. The marketplace that lists this plugin is `../.claude-plugin/marketplace.json`. See `../docs/plans/2026-12-07-plugin-brainstorm.md` for the design.
