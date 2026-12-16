# Security

## Reporting a problem

Please report security problems privately, not in a public issue: on this
repository's **Security** tab, choose **Report a vulnerability**. Say what you
found, where (the website, the `shortlist-resume` npm package and its MCP
server, the hosted MCP server, or the Claude plugin), and how to reproduce it.

## What is covered

- The web app: it keeps resumes in the browser's own storage and sends them nowhere.
- `shortlist-resume` on npm: the CLI and local MCP server. Releases are published from `.github/workflows/release.yml` with npm provenance.
- The hosted MCP server in `hosted/`: stateless, no sign-in, stores and logs nothing.
- The plugin and skills in `plugin/` and `skills/`.

Only the newest release of the npm package gets fixes.
