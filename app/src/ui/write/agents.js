// The AI apps people use, and the links that open them.
//
// Checked on 17 December 2026 (sources in docs/plans/2026-12-17-agent-links.md):
// - `fill` is set only where the message lands in the box and waits for the person to send it. Perplexity and
//   Mistral send as soon as they open and Gemini and Copilot take no message, so there it is copied to paste.
// - `add` opens the app's own place for adding a connector. Claude's comes filled in (a documented link).
export const CHECKED = "17 December 2026";

const NAME = "GleamCV";
const q = encodeURIComponent;

export const AGENTS = [
  {
    id: "claude",
    name: "Claude",
    home: "https://claude.ai/new",
    fill: (text) => `https://claude.ai/new?q=${q(text)}`,
    add: (address) => `https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=${NAME}&connectorUrl=${q(address)}`,
    addLabel: "Add to Claude",
    filled: true,
    steps: ["The name and address are filled in. If it asks about sign-in, choose No sign-in. Then click Add.", "In a chat, open the + menu, choose Connectors and switch GleamCV on."],
    note: "The free plan allows one custom connector.",
  },
  {
    id: "chatgpt",
    name: "ChatGPT",
    home: "https://chatgpt.com/",
    // Not ?q=, which many sites use: it sends at once for someone who is not signed in.
    fill: (text) => `https://chatgpt.com/?prompt=${q(text)}`,
    add: () => "https://chatgpt.com/plugins",
    addLabel: "Open ChatGPT's plugins",
    steps: ["On a computer, click + and choose Add custom MCP server.", "Name it GleamCV, paste the address, and choose no authentication.", "Accept the warning, create it, and install it."],
    note: "Not there? Your plan may not allow it. OpenAI lists it for Business, Enterprise and Edu.",
  },
  {
    id: "gemini",
    name: "Gemini",
    home: "https://gemini.google.com/app",
    add: () => "https://gemini.google.com/app",
    addLabel: "Open Gemini",
    steps: ["On a computer, open Settings, then Connected Apps, then Custom apps.", "Paste the address and connect it."],
    note: "Google offers this only to adults in the US, in English, with a personal account.",
  },
  {
    id: "perplexity",
    name: "Perplexity",
    home: "https://www.perplexity.ai/",
    add: () => "https://www.perplexity.ai/",
    addLabel: "Open Perplexity",
    steps: ["Open Plugins, then Add custom, Add MCP connector, Remote.", "Name it GleamCV and paste the address. Under Advanced, set authentication to None.", "Tick the warning, click Add, then click GleamCV's card to switch it on."],
    note: "Needs a paid plan.",
  },
  {
    id: "grok",
    name: "Grok",
    home: "https://grok.com/",
    fill: (text) => `https://grok.com/?q=${q(text)}`,
    add: () => "https://grok.com/connectors",
    addLabel: "Open Grok's connectors",
    steps: ["Click New Connector, then Custom.", "Name it GleamCV and paste the address."],
  },
  {
    id: "mistral",
    name: "Mistral",
    home: "https://chat.mistral.ai/chat",
    add: () => "https://chat.mistral.ai/chat",
    addLabel: "Open Mistral",
    steps: ["Open Connectors, click Add Connector, then Custom MCP Connector.", "Name it GleamCV, paste the address and click Connect."],
  },
  // No place for a custom connector in the personal app, so only a copied prompt works here.
  { id: "copilot", name: "Copilot", home: "https://copilot.microsoft.com/" },
];

// A link much longer than this is cut or refused by some of them; past it the app opens empty and the text is pasted.
export const FILL_MAX = 6000;

// Where to send someone with this text, and whether it arrives filled in.
export function openAgent(agent, text) {
  const href = agent.fill?.(text);
  return href && href.length <= FILL_MAX ? { href, filled: true } : { href: agent.home, filled: false };
}

// Editors and terminals. The two web links hand over to the installed editor, which shows what it will add and asks first.
const base64 = (value) => btoa(JSON.stringify(value));
export const editorLinks = (address) => [
  { id: "cursor", label: "Add to Cursor", href: `https://cursor.com/install-mcp?name=gleamcv&config=${q(base64({ url: address }))}` },
  { id: "vscode", label: "Add to VS Code", href: `https://vscode.dev/redirect?url=${q(`vscode:mcp/install?${q(JSON.stringify({ name: "gleamcv", type: "http", url: address }))}`)}` },
];
export const commands = (address) => [
  { id: "claude-code", name: "Claude Code", command: `claude mcp add --scope user --transport http gleamcv ${address}` },
  { id: "codex", name: "Codex", command: `codex mcp add gleamcv --url ${address}` },
  { id: "gemini-cli", name: "Gemini CLI", command: `gemini mcp add --scope user --transport http gleamcv ${address}` },
];
