import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { RESOURCE_MIME_TYPE } from "@modelcontextprotocol/ext-apps/server";
import { createMcpServer } from "../lib/mcp.js";
import { PREVIEW_URI } from "../lib/mcp-app.js";
import { pdfImages } from "../lib/preview.js";

const fixtures = new URL("./fixtures/", import.meta.url).pathname;
const samplePdf = new URL("../../designs/hallmark/screenshots/print.pdf", import.meta.url).pathname;
let ws, client, server;

beforeAll(async () => {
  ws = mkdtempSync(join(tmpdir(), "shortlist-mcp-app-"));
  server = createMcpServer({ cwd: ws });
  client = new Client({ name: "test", version: "1.0.0" });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(a), client.connect(b)]);
});
afterAll(async () => {
  await client.close();
  await server.close();
  rmSync(ws, { recursive: true, force: true });
});

describe("the MCP App preview", () => {
  it("links the preview page from the resume tools", async () => {
    const { tools } = await client.listTools();
    for (const name of ["preview_resume", "save_resume", "patch_resume", "apply_style"]) {
      expect(tools.find((t) => t.name === name)._meta?.ui?.resourceUri, name).toBe(PREVIEW_URI);
    }
    expect(tools.find((t) => t.name === "render_pdf")._meta?.ui).toBeUndefined();
    expect(tools.find((t) => t.name === "preview_resume").annotations.readOnlyHint).toBe(true);
  });

  it("serves the page as an MCP App, with the host bridge inlined and nothing fetched", async () => {
    expect(RESOURCE_MIME_TYPE).toBe("text/html;profile=mcp-app");
    const { resources } = await client.listResources();
    expect(resources).toContainEqual(expect.objectContaining({ uri: PREVIEW_URI, mimeType: RESOURCE_MIME_TYPE }));
    const { contents } = await client.readResource({ uri: PREVIEW_URI });
    expect(contents).toHaveLength(1);
    expect(contents[0]).toMatchObject({ uri: PREVIEW_URI, mimeType: RESOURCE_MIME_TYPE });
    const html = contents[0].text;
    expect(html).toMatch(/^<!doctype html>/);
    expect(html).toContain("globalThis.ShortlistBridge=");
    expect(html).toContain("Open in editor");
    expect(html).not.toMatch(/<script[^>]+src=/);
    expect(html).not.toMatch(/\bexport\s*\{/);
  });

  it("keeps the text result for text-only hosts and adds structuredContent", async () => {
    const resume = JSON.parse(readFileSync(join(fixtures, "seed.json"), "utf8"));
    const saved = await client.callTool({ name: "save_resume", arguments: { file: "resume.json", resume } });
    expect(JSON.parse(saved.content[0].text)).toMatchObject({ file: "resume.json", person: "Jane Doe" });
    expect(saved.structuredContent).toMatchObject({ file: "resume.json", person: "Jane Doe" });
    const patched = await client.callTool({
      name: "patch_resume",
      arguments: { file: "resume.json", ops: [{ op: "set", path: "info.title", value: "Staff Engineer" }] },
    });
    expect(patched.structuredContent).toMatchObject({ file: "resume.json" });
    const dealt = await client.callTool({ name: "deal_styles", arguments: { seed: "app test" } });
    const card = JSON.parse(dealt.content[0].text).cards[0];
    const styled = await client.callTool({ name: "apply_style", arguments: { path: "resume.json", card } });
    expect(styled.structuredContent).toMatchObject({ file: "resume.json", theme: { template: card.template } });
    const editor = await client.callTool({ name: "open_editor", arguments: { path: "resume.json" } });
    expect(editor.structuredContent.url).toMatch(/^http:\/\/(127\.0\.0\.1|localhost):\d+/);
    const failed = await client.callTool({ name: "patch_resume", arguments: { file: "missing.json", ops: [{ op: "remove", path: "x" }] } });
    expect(failed.isError).toBe(true);
    expect(failed.structuredContent).toBeUndefined();
  });

  it("draws each page of the printed PDF as a picture", async () => {
    const images = await pdfImages(readFileSync(samplePdf));
    expect(images).toHaveLength(2);
    expect(images[0]).toMatch(/^data:image\/png;base64,iVBOR/);
    expect(images[0].length).toBeGreaterThan(20_000);
  });
});
