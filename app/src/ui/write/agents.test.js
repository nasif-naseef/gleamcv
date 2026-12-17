import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AGENTS, FILL_MAX, commands, editorLinks, openAgent } from "./agents";

const ADDRESS = "https://gleamcv.pages.dev/mcp";
const agent = (id) => AGENTS.find((a) => a.id === id);

describe("links that open an AI", () => {
  it("carry the message whole, in any script, only where the person still presses send", () => {
    const text = "Line one & two?\n“Zoë” 王 #1 100%";
    expect(new URL(openAgent(agent("claude"), text).href).searchParams.get("q")).toBe(text);
    expect(new URL(openAgent(agent("chatgpt"), text).href).searchParams.get("prompt")).toBe(text);
    expect(new URL(openAgent(agent("grok"), text).href).searchParams.get("q")).toBe(text);
    for (const id of ["gemini", "perplexity", "mistral", "copilot"]) expect(openAgent(agent(id), text)).toEqual({ href: agent(id).home, filled: false });
  });

  it("open empty, to paste, when the text is too long for a link", () => {
    expect(openAgent(agent("claude"), "a".repeat(FILL_MAX))).toEqual({ href: agent("claude").home, filled: false });
  });

  it("hand an editor the address in the form it reads", () => {
    const [cursor, vscode] = editorLinks(ADDRESS).map((l) => new URL(l.href));
    expect(JSON.parse(atob(cursor.searchParams.get("config")))).toEqual({ url: ADDRESS });
    const inner = vscode.searchParams.get("url");
    expect(inner).toMatch(/^vscode:mcp\/install\?/);
    expect(JSON.parse(decodeURIComponent(inner.split("?")[1]))).toEqual({ name: "gleamcv", type: "http", url: ADDRESS });
  });

  it("are the same on the landing page and in the README", () => {
    const readme = readFileSync("README.md", "utf8");
    const landing = readFileSync("app/welcome/index.html", "utf8");
    expect(landing.replaceAll("&amp;", "&")).toContain(agent("claude").add(ADDRESS));
    for (const href of [agent("claude").add(ADDRESS), ...editorLinks(ADDRESS).map((l) => l.href)]) expect(readme).toContain(`](${href})`);
    for (const { command } of commands(ADDRESS)) expect(command).toMatch(/gleamcv .*https:\/\/gleamcv\.pages\.dev\/mcp$/);
  });
});
