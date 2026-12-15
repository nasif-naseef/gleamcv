# Agent workspace tools (2026-12-15)

Nasif asked for AI agents (Claude Code, Claude Desktop, others) to generate, curate and keep track of resumes through Shortlist. Before this, the MCP server could only read and check a resume; agents wrote every file by hand, so an edit could not be undone and nothing recorded which copy was for which job.

## What was built

`engine/lib/workspace.js` and nine MCP tools over it: `workspace_status`, `save_resume`, `patch_resume`, `list_versions`, `restore_version`, `tailor_resume`, `track_application`, `list_applications`, `list_templates`. The track-applications, tailor-resume and shortlist skills now prefer them.

## Decisions

- **The workspace is the folder, not a database.** Resume files stay Shortlist backups the editor opens; `applications.json` stays the editor's file. Shortlist's own bookkeeping lives in `.shortlist/` (lineage and version notes in `workspace.json`, old versions in `history/<file>/`). A broken `workspace.json` loses notes and lineage, never a resume.
- **Every write keeps the version it replaces.** Agents make mistakes; a version per save is cheap and makes any edit reversible. Restoring keeps the current file as a version too.
- **Writes go through the app's normaliser** and report what didn't stick, the same list `validate` gives. A value the app would drop is reported, not silently kept.
- **Patch ops are set / insert / remove by path**, all or none. Simpler than JSON Patch, enough for every field, and a bad path writes nothing. `__proto__`, `constructor` and `prototype` are refused.
- **Paths are confined.** Agents read text other people wrote, so a tool call can only write `.json` resume files inside the folder, `applications.json` (only through the tracker tools) and `.shortlist/`.
- **The applications helpers moved** from `jobs.js` to `applications.js` (no React), so the engine shares the editor's normaliser; `jobs.js` re-exports them.
- **The preview in the chat is an MCP App** (`ui://shortlist/preview.html`, from `@modelcontextprotocol/ext-apps` 1.x to match the SDK). It shows pictures of the real PDF, printed by `render` and drawn by pdf.js, so the preview is still the PDF and there is no second renderer. The pictures go in the result's `_meta`, not `structuredContent`, so they don't fill the model's context. The host bridge is inlined into the page so it works offline under the default sandbox policy. `save_resume`, `patch_resume` and `apply_style` show the same page, which prints the file they wrote through `preview_resume`; render_pdf doesn't, since it already writes a file to open.
- **Not yet:** a one-click Desktop bundle (.mcpb); planned as a later pull request. No CLI commands for these tools yet: shell agents can use the MCP server.

## Update: choosing the folder (2026-12-15)

Claude Desktop starts MCP servers outside the person's folder, so the workspace tools would write
wherever that is. `shortlist-resume mcp --dir <folder>` (or `SHORTLIST_DIR`) sets the folder for every
tool's relative paths and the workspace. It must exist; `~` is expanded. Without it the server keeps
using the folder it was started in, as Claude Code and the plugins do.

## Update: a link back to the website

The MCP server and `open` run the editor on this computer and never touch the website, so people who meet Shortlist through an agent had no way to find it. Now:

- The editor's top bar shows a "Website" link everywhere except on the website itself. Its tip says that resumes saved locally don't show on the website, since each address keeps its own browser storage.
- The MCP server names the website in its server info (`websiteUrl`), and `open_editor` returns it as `site` and in its note.
- The npm package's `homepage` is the website, so the npm page links to it.
