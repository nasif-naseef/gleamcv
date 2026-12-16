# Security

## Reporting a problem

Please report security problems privately, not in a public issue: on this
repository's **Security** tab, choose **Report a vulnerability**. Say what you
found, where (the website, the `shortlist-resume` npm package and its MCP
server, the hosted MCP server, or the Claude plugin), and how to reproduce it.

## What is covered

- The web app: it keeps resumes in the browser's own storage. A resume leaves the browser in one case only: a live AI session you start, which keeps a copy on the server until 30 minutes after its page closes. Share links carry the resume after the `#`, which browsers never send.
- `shortlist-resume` on npm: the CLI and local MCP server. Releases are published from `.github/workflows/release.yml` with npm provenance.
- The hosted MCP server in `hosted/`: no sign-in. Its `/mcp` endpoint stores and logs nothing; only a live session, started from the editor, holds a resume, and only until the session ends.
- The plugin and skills in `plugin/` and `skills/`.

Only the newest release of the npm package gets fixes.
