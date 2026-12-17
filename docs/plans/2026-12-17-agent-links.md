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
