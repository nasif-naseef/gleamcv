import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, existsSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createMcpServer } from "../lib/mcp.js";

const fixtures = new URL("./fixtures/", import.meta.url).pathname;
const root = mkdtempSync(join(tmpdir(), "gleamcv-guard-"));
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

  it("refuses a write through a link to a file that doesn't exist yet", async () => {
    symlinkSync(join(outside, "new.pdf"), join(folder, "dangle.pdf"));
    const r = await call("render_pdf", { path: "resume.json", out: "dangle.pdf" });
    expect(r.isError).toBe(true);
    expect(r.data).toMatch(/outside the resume folder/);
    expect(existsSync(join(outside, "new.pdf"))).toBe(false);
  });

  it("keeps the earlier file when an export overwrites someone's own JSON Resume file or a PDF", async () => {
    writeFileSync(join(folder, "theirs.json"), JSON.stringify({ basics: { name: "Hand Written Person" } }));
    const r = await call("export_resume", { path: "resume.json", format: "jsonresume", out: "theirs.json" });
    expect(r.isError).toBe(false);
    const dir = join(folder, ".shortlist", "history", "theirs.json");
    const kept = readdirSync(dir);
    expect(kept).toHaveLength(1);
    expect(readFileSync(join(dir, kept[0]), "utf8")).toMatch(/Hand Written Person/);
    writeFileSync(join(folder, "old.txt"), "older text");
    await call("export_resume", { path: "resume.json", format: "text", out: "old.txt" });
    const txt = readdirSync(join(folder, ".shortlist", "history", "old.txt"));
    expect(readFileSync(join(folder, ".shortlist", "history", "old.txt", txt[0]), "utf8")).toBe("older text");
  });

  it("refuses to keep versions through a .shortlist folder that is a link", async () => {
    const other = join(root, "ws2");
    mkdirSync(other);
    mkdirSync(join(outside, "meta"));
    writeFileSync(join(other, "resume.json"), readFileSync(join(fixtures, "seed.json")));
    symlinkSync(join(outside, "meta"), join(other, ".shortlist"));
    const second = createMcpServer({ cwd: other });
    const c = new Client({ name: "t", version: "1" });
    const [a, b] = InMemoryTransport.createLinkedPair();
    await Promise.all([second.connect(a), c.connect(b)]);
    const r = await c.callTool({ name: "patch_resume", arguments: { file: "resume.json", ops: [{ op: "set", path: "info.name", value: "X" }] } });
    expect(r.isError).toBe(true);
    expect(readdirSync(join(outside, "meta"))).toEqual([]);
    await c.close();
    await second.close();
  });

  it("reads only inside the folder, so a tool can't echo another file", async () => {
    writeFileSync(join(outside, "secret.json"), JSON.stringify({ token: "SECRET-TOKEN-123" }));
    for (const [tool, args] of [["validate_resume", { path: join(outside, "secret.json") }], ["validate_resume", { path: "/etc/passwd" }], ["pdf_text", { path: join(outside, "x.pdf") }]]) {
      const r = await call(tool, args);
      expect(r.isError, tool).toBe(true);
      expect(JSON.stringify(r.data)).not.toMatch(/SECRET-TOKEN|root:/);
    }
  });

  it("reads an old resume PDF from outside the folder, but nothing that isn't a PDF", async () => {
    await call("render_pdf", { path: "resume.json", out: "old.pdf" });
    const old = join(outside, "old cv.pdf");
    writeFileSync(old, readFileSync(join(folder, "old.pdf")));
    const r = await call("pdf_text", { path: old });
    expect(r.isError).toBe(false);
    expect(JSON.stringify(r.data)).toMatch(/Jane Doe/);
    writeFileSync(join(outside, "fake.pdf"), "SECRET-TOKEN-123");
    const fake = await call("pdf_text", { path: join(outside, "fake.pdf") });
    expect(fake.isError).toBe(true);
    expect(JSON.stringify(fake.data)).not.toMatch(/SECRET-TOKEN/);
  });

  it("reads a PDF or resume from a folder outside only if it is not in a hidden folder, after following links", async () => {
    await call("render_pdf", { path: "resume.json", out: "old2.pdf" });
    const pdf = readFileSync(join(folder, "old2.pdf"));
    const hidden = join(outside, ".ssh");
    mkdirSync(hidden, { recursive: true });
    writeFileSync(join(hidden, "doc.pdf"), pdf);
    writeFileSync(join(hidden, "me.json"), readFileSync(join(fixtures, "seed.json")));
    writeFileSync(join(outside, "notes.txt"), "SECRET-TOKEN-123");
    symlinkSync(join(hidden, "doc.pdf"), join(outside, "innocent.pdf"));
    symlinkSync(join(outside, "notes.txt"), join(outside, "disguised.pdf"));
    symlinkSync(join(hidden, "me.json"), join(outside, "innocent.json"));
    symlinkSync(join(outside, "notes.txt"), join(outside, "disguised.json"));
    for (const [tool, path] of [
      ["pdf_text", join(hidden, "doc.pdf")],
      ["pdf_text", join(outside, "innocent.pdf")],
      ["pdf_text", join(outside, "disguised.pdf")],
      ["open_editor", join(hidden, "me.json")],
      ["open_editor", join(outside, "innocent.json")],
      ["open_editor", join(outside, "disguised.json")],
    ]) {
      const r = await call(tool, { path });
      expect(r.isError, `${tool} ${path}`).toBe(true);
      expect(JSON.stringify(r.data)).not.toMatch(/SECRET-TOKEN/);
    }
    // A .json file that only starts with "{" is not a resume, and its text is not put in the page.
    writeFileSync(join(outside, "secret.json"), JSON.stringify({ token: "SECRETJSONTOKEN", other: [1, 2] }));
    const notResume = await call("open_editor", { path: join(outside, "secret.json") });
    expect(notResume.isError).toBe(true);
    expect(JSON.stringify(notResume.data)).not.toMatch(/SECRETJSONTOKEN/);
    // A plain folder outside (Downloads) still works for both.
    expect((await call("pdf_text", { path: join(outside, "old cv.pdf") })).isError).toBe(false);
    expect((await call("open_editor", { path: join(outside, "other.json") })).isError).toBe(false);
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
    const capitals = ".shortlist".toUpperCase();
    const other = await call("render_pdf", { path: "resume.json", out: `${capitals}/x.pdf` });
    expect(other.isError).toBe(true);
    expect(existsSync(join(folder, capitals))).toBe(false);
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
