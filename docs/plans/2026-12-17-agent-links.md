# Links into the AI apps people use

Date: 2026-12-17. The owner asked for proper links for the popular agents.

| App | Open with the message | Add GleamCV | Checked how |
|---|---|---|---|
| Claude | `claude.ai/new?q=`, waits for send | Documented link, name and address filled in | Sign-in keeps the link's values (seen); the rest from [Anthropic's docs](https://claude.com/docs/connectors/building/directory-vs-custom) and [a November 2026 test](https://dev.to/davidgomezdev/how-to-open-chatgpt-claude-gemini-perplexity-and-mistral-with-a-prompt-from-a-link-tested-5db) |
| ChatGPT | `chatgpt.com/?prompt=`, waits for send | `chatgpt.com/plugins`, then by hand | Opened signed out: `?prompt=` filled the box, `?q=` did not leave it there. Plans: [OpenAI help](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt) names Business, Enterprise and Edu |
| Grok | `grok.com/?q=`, asks before sending | `grok.com/connectors` | Opened signed out, the text arrived; [xAI docs](https://docs.grok.com/grok/connectors) |
| Gemini | None; copied | Settings, Connected Apps, Custom apps (US, 18+, English) | [Google help](https://support.google.com/gemini/answer/17209137) |
| Perplexity | `?q=` sends at once, so not used; copied | Plugins, Add custom (paid) | [Perplexity help](https://www.perplexity.ai/help-center/en/articles/13915507-adding-custom-remote-connectors) |
| Mistral | `?q=` sends at once, so not used; copied | Connectors, Custom MCP Connector | [Mistral docs](https://docs.mistral.ai/le-chat/knowledge-integrations/connectors/mcp-connectors) |
| Copilot | None; copied | Not in the personal app | Third-party guides only |
| Cursor | | `cursor.com/install-mcp` | Opened: it launches `cursor://…/mcp/install`. `cursor.com/link/mcp/install` says "not supported" |
| VS Code | | `vscode.dev/redirect?url=vscode:mcp/install?…` | It redirects to the `vscode:` link; not tried with the editor. [Docs](https://code.visualstudio.com/api/extension-guides/ai/mcp) |
| Claude Code, Codex, Gemini CLI | | One command each | Each run against the live address with empty settings: added; Claude Code connected |

## Decisions

1. **Fill in only where the person still presses send.** A link that sends by itself takes the last word away.
2. **Always copy as well.** Some apps lose the text at sign-in, and links change without notice; pasting always works.
3. **A link over 6,000 characters opens the app empty**, and the text is pasted.
4. **Say that a link stays in the browser's history.** The session code in it dies with the session.
5. The table of apps is one file, `app/src/ui/write/agents.js`. Check it again when an app changes its screens.

## The plugin and the local MCP server

Each was installed on 17 December 2026 from the public repository and npm, with empty settings: Claude Code 2.1.351 (both ways), Codex 0.167.0, Gemini CLI 0.72.1, `npx skills`, `npx gleamcv` and the `.mcpb` (its server started by hand, not in Claude Desktop). All installed. The server answered with 26 tools in each form tried: 0.4 s from the `.mcpb`, 5 s from npm's cache, 40 s on a first download.

- Codex stops waiting after 10 seconds by default, so its plugin file is now its own (`plugin/mcp.codex.json`) with 180. Claude Code has no such setting in a plugin, so the README says to run `doctor` first or press Reconnect.
- VS Code has a documented [plugin link](https://code.visualstudio.com/docs/agent-customization/agent-plugins). Not tried: there is no VS Code on this computer. Cursor has no such link for a plugin, only for an MCP server.
- Claude has no link that adds a plugin marketplace; people add `nasif-naseef/gleamcv` by hand.
