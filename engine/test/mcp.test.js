import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { createMcpServer } from "../lib/mcp.js";

const fixtures = new URL("./fixtures/", import.meta.url).pathname;
const dir = mkdtempSync(join(tmpdir(), "shortlist-mcp-"));
let client, server;

beforeAll(async () => {
  server = createMcpServer({ cwd: fixtures });
  client = new Client({ name: "test", version: "1.0.0" });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(a), client.connect(b)]);
});
afterAll(async () => {
  await client.close();
  await server.close();
  rmSync(dir, { recursive: true, force: true });
});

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

describe("the MCP server", () => {
  it("lists its tools, with read-only ones marked", async () => {
    const { tools } = await client.listTools();
    const names = tools.map((t) => t.name).sort();
    expect(names).toEqual([
      "apply_style",
      "ats_check",
      "compare_resumes",
      "count_pages",
      "deal_styles",
      "example_resume",
      "fit_to_pages",
      "match_job_ad",
      "open_editor",
      "pdf_text",
      "render_pdf",
      "resume_format",
      "validate_resume",
    ]);
    expect(tools.find((t) => t.name === "validate_resume").annotations.readOnlyHint).toBe(true);
    expect(tools.find((t) => t.name === "render_pdf").annotations?.readOnlyHint).not.toBe(true);
  });

  it("explains the format and gives examples", async () => {
    expect((await call("resume_format")).data).toMatch(/^# The Shortlist resume file/);
    expect((await call("example_resume", { mode: "student" })).data).toMatchObject({ format: "shortlist", resume: { mode: "student" } });
  });

  it("validates by path (relative to the project) or by object", async () => {
    expect((await call("validate_resume", { path: "seed.json" })).data).toMatchObject({ ok: true, person: "Jane Doe", changes: [] });
    const inline = await call("validate_resume", { resume: { info: { name: "Ada" }, hobbies: ["chess"] } });
    expect(inline.data.changes).toContainEqual({ path: "hobbies", kind: "dropped", from: ["chess"] });
  });

  it("matches a job ad against the resume", async () => {
    const { data } = await call("match_job_ad", { path: "seed.json", ad: "We need Zorblax, Zorblax and Zorblax people." });
    expect(data.terms.find((t) => t.term === "Zorblax")).toMatchObject({ found: false });
    expect(data.total).toBe(data.terms.length);
  });

  it("won't write a PDF over some other kind of file", async () => {
    const bad = await call("render_pdf", { path: "seed.json", out: join(dir, "profile.sh") });
    expect(bad).toMatchObject({ isError: true, data: expect.stringMatching(/must be written to a \.pdf file/) });
  });

  it("reports mistakes as tool errors, not crashes", async () => {
    expect(await call("validate_resume", {})).toMatchObject({ isError: true, data: expect.stringMatching(/path to a resume file/) });
    expect(await call("validate_resume", { path: "missing.json" })).toMatchObject({ isError: true, data: expect.stringMatching(/No such file/) });
    expect(await call("validate_resume", { resume: {} })).toMatchObject({ isError: true, data: expect.stringMatching(/no resume content/) });
  });

  it("counts pages, renders the PDF and reads it back", async () => {
    expect((await call("count_pages", { path: "seed.json" })).data).toEqual({ pages: 1 });
    expect((await call("fit_to_pages", { path: "seed.json" })).data).toMatchObject({ fits: true, steps: [], theme: {} });
    expect((await call("fit_to_pages", { resume: { info: { name: "A" } }, apply: true })).isError).toBe(true);
    const out = join(dir, "cv.pdf");
    const rendered = await call("render_pdf", { path: "seed.json", out });
    expect(rendered.data).toMatchObject({ pages: 1, previewPages: 1, match: true });
    expect(statSync(out).size).toBeGreaterThan(5_000);
    const text = await call("pdf_text", { path: out });
    expect(text.data.pages[0]).toContain("Jane Doe");
  });

  it("runs the ATS check", async () => {
    const { data } = await call("ats_check", { path: "seed.json", keywords: ["React", "Haskell"] });
    expect(data.ok).toBe(true);
    expect(data.checks.find((c) => c.id === "keywords")).toMatchObject({ status: "warn", detail: "Missing: Haskell." });
  });

  it("compares an old CV's text with a resume file, and an edited copy with its master", async () => {
    const same = await call("compare_resumes", { sourceText: "Jane Doe\nLed a team of five building the billing platform.", target: "seed.json" });
    expect(same.data).toMatchObject({ coverage: 1, missing: [] });
    const seed = JSON.parse(readFileSync(join(fixtures, "seed.json"), "utf8"));
    const copy = structuredClone(seed);
    (copy.resume ?? copy).skills.push("Kubernetes");
    const changed = await call("compare_resumes", { source: "seed.json", targetResume: copy });
    expect(changed.data.newNames).toEqual(["Kubernetes"]);
    expect(await call("compare_resumes", { target: "seed.json" })).toMatchObject({ isError: true });
  });

  it("opens the editor and gives back its URL", async () => {
    const { data } = await call("open_editor", { path: "seed.json" });
    expect(data.url).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/$/);
    expect((await fetch(data.url)).status).toBe(200);
  });
});

describe("style ideas", () => {
  it("deals the same cards from the same seed, and puts one on a resume file", async () => {
    const first = await call("deal_styles", { seed: "calm-harbour-12", mode: "developer" });
    expect(first.isError).toBe(false);
    expect(first.data.cards).toHaveLength(3);
    expect((await call("deal_styles", { seed: "calm-harbour-12", mode: "developer" })).data).toEqual(first.data);
    const again = await call("deal_styles", { seed: "calm-harbour-12", mode: "developer", round: 1, exclude: first.data.cards.map((c) => c.code) });
    expect(again.data.cards.map((c) => c.code)).not.toContain(first.data.cards[0].code);
    expect((await call("deal_styles", { nudges: ["louder"] })).isError).toBe(true);
    expect((await call("deal_styles")).data.seed).toMatch(/^[a-z]+-[a-z]+-\d+$/);

    const card = first.data.cards[0];
    const out = join(dir, "styled.json");
    writeFileSync(out, readFileSync(join(fixtures, "seed.json")));
    const written = await call("apply_style", { path: out, card });
    expect(written.isError).toBe(false);
    const theme = JSON.parse(readFileSync(out, "utf8")).theme;
    expect(theme).toMatchObject({ template: card.template, styledFor: card.template, primary: card.primary, fontFamily: card.fontFamily });
    expect(JSON.parse(readFileSync(out, "utf8")).info.name).toBe("Jane Doe");
    expect((await call("apply_style", { path: out, card: { ...card, template: "nope" } })).isError).toBe(true);
  });
});

describe("shortlist-resume mcp (stdio)", () => {
  it("speaks MCP over stdin and stdout", async () => {
    const transport = new StdioClientTransport({ command: process.execPath, args: [new URL("../cli.js", import.meta.url).pathname, "mcp"], cwd: fixtures, stderr: "pipe" });
    const stdio = new Client({ name: "stdio-test", version: "1.0.0" });
    await stdio.connect(transport);
    try {
      expect((await stdio.listTools()).tools.length).toBe(13);
      const result = await stdio.callTool({ name: "validate_resume", arguments: { path: "seed.json" } });
      expect(JSON.parse(result.content[0].text)).toMatchObject({ ok: true, person: "Jane Doe" });
    } finally {
      await stdio.close();
    }
  });
});
