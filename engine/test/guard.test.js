import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, readFileSync, existsSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createMcpServer } from "../lib/mcp.js";

const fixtures = new URL("./fixtures/", import.meta.url).pathname;
const root = mkdtempSync(join(tmpdir(), "shortlist-guard-"));
const folder = join(root, "resumes");
const extra = join(root, "out");
const outside = join(root, "elsewhere");
let client, server;

async function start(options) {
  server = createMcpServer({ cwd: folder, ...options });
  client = new Client({ name: "test", version: "1.0.0" });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(a), client.connect(b)]);
}
const call = async (name, args = {}) => {
  const result = await client.callTool({ name, arguments: args });
  const text = result.content[0].text;
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { isError: Boolean(result.isError), data };
};

beforeAll(async () => {
  for (const d of [folder, extra, outside]) mkdirSync(d, { recursive: true });
  writeFileSync(join(folder, "resume.json"), readFileSync(join(fixtures, "seed.json")));
  writeFileSync(join(outside, "other.json"), readFileSync(join(fixtures, "seed.json")));
  symlinkSync(outside, join(folder, "link"));
  symlinkSync(join(outside, "other.json"), join(folder, "alias.json"));
  await start({ outDir: extra });
});
afterAll(async () => {
  await client.close();
  await server.close();
  rmSync(root, { recursive: true, force: true });
});

describe("writing only where allowed", () => {
  it("refuses a PDF or export that climbs out of the folder", async () => {
    for (const [tool, args] of [
      ["render_pdf", { path: "resume.json", out: "../escape.pdf" }],
      ["export_resume", { path: "resume.json", format: "text", out: "../escape.txt" }],
      ["render_pdf", { path: "resume.json", out: join(outside, "abs.pdf") }],
    ]) {
      const r = await call(tool, args);
      expect(r.isError, tool).toBe(true);
      expect(r.data).toMatch(/outside the resume folder/);
    }
    expect(existsSync(join(root, "escape.pdf"))).toBe(false);
    expect(existsSync(join(outside, "abs.pdf"))).toBe(false);
  });

  it("follows symlinks before deciding", async () => {
    const viaDir = await call("export_resume", { path: "resume.json", format: "text", out: "link/leak.txt" });
    expect(viaDir.isError).toBe(true);
    expect(existsSync(join(outside, "leak.txt"))).toBe(false);
    const viaFile = await call("patch_resume", { file: "alias.json", ops: [{ op: "set", path: "info.name", value: "X" }] });
    expect(viaFile.isError).toBe(true);
    expect(JSON.parse(readFileSync(join(outside, "other.json"), "utf8")).info.name).toBe("Jane Doe");
  });

  it("allows the one extra output folder, and nothing else", async () => {
    const ok = await call("export_resume", { path: "resume.json", format: "text", out: join(extra, "cv.txt") });
    expect(ok.isError).toBe(false);
    expect(readFileSync(join(extra, "cv.txt"), "utf8")).toMatch(/^Jane Doe/);
    expect((await call("export_resume", { path: "resume.json", format: "text", out: "notes/cv.txt" })).isError).toBe(false);
  });

  it("never replaces the master resume or the tracker with an export", async () => {
    const master = await call("export_resume", { path: "resume.json", format: "jsonresume", out: "resume.json" });
    expect(master).toMatchObject({ isError: true, data: expect.stringMatching(/\.json|already a resume/) });
    await call("track_application", { company: "Acme", role: "Dev" });
    const tracker = await call("export_resume", { path: "resume.json", format: "text", out: "applications.txt" });
    expect(tracker.isError).toBe(false);
    const clash = await call("render_pdf", { path: "resume.json", out: ".shortlist/x.pdf" });
    expect(clash.isError).toBe(true);
    expect(JSON.parse(readFileSync(join(folder, "resume.json"), "utf8")).info.name).toBe("Jane Doe");
  });

  it("keeps the version a fit or a style replaces", async () => {
    const card = (await call("deal_styles", { seed: "guard-1" })).data.cards[0];
    const styled = await call("apply_style", { path: "resume.json", card });
    expect(styled.isError).toBe(false);
    expect(styled.data.version).toBeTruthy();
    const versions = (await call("list_versions", { file: "resume.json" })).data;
    expect(versions.map((v) => v.note)).toContain("apply style");
    expect(JSON.parse(readFileSync(join(folder, "resume.json"), "utf8")).info.name).toBe("Jane Doe");
  });

  it("reads files for compare only inside the same folders", async () => {
    const r = await call("compare_resumes", { source: join(outside, "other.json"), target: "resume.json" });
    expect(r.isError).toBe(true);
    expect(r.data).toMatch(/outside the resume folder/);
    const ok = await call("compare_resumes", { source: "resume.json", target: "resume.json" });
    expect(ok.isError).toBe(false);
  });
});
