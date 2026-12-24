import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { createMcpServer } from "../lib/mcp.js";

const fixtures = new URL("./fixtures/", import.meta.url).pathname;
const dir = mkdtempSync(join(tmpdir(), "gleamcv-mcp-"));
let client, server;

beforeAll(async () => {
  server = createMcpServer({ cwd: fixtures, outDir: dir });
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

// A client on a server whose resume folder is `cwd`.
async function workspaceClient(cwd, options = {}) {
  const srv = createMcpServer({ cwd, ...options });
  const cli = new Client({ name: "test", version: "1.0.0" });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await Promise.all([srv.connect(a), cli.connect(b)]);
  const run = async (name, args = {}) => {
    const result = await cli.callTool({ name, arguments: args });
    const text = result.content[0].text;
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
    return { isError: Boolean(result.isError), data };
  };
  return { call: run, close: async () => (await cli.close(), await srv.close()) };
}

describe("the MCP server", () => {
  it("takes a paper size where pages are counted or printed", async () => {
    const { tools } = await client.listTools();
    for (const name of ["count_pages", "render_pdf", "fit_to_pages"]) {
      expect(tools.find((t) => t.name === name).inputSchema.properties.paper.enum).toEqual(["a4", "letter"]);
    }
  });

  it("lists its tools, with read-only ones marked", async () => {
    const { tools } = await client.listTools();
    const names = tools.map((t) => t.name).sort();
    expect(names).toEqual([
      "apply_style",
      "ats_check",
      "check_resume",
      "compare_resumes",
      "count_pages",
      "deal_styles",
      "example_resume",
      "export_resume",
      "fit_to_pages",
      "list_applications",
      "list_templates",
      "list_versions",
      "match_job_ad",
      "open_editor",
      "patch_resume",
      "pdf_text",
      "preview_resume",
      "render_pdf",
      "restore_version",
      "resume_format",
      "save_resume",
      "set_page_settings",
      "share_link",
      "tailor_resume",
      "track_application",
      "validate_resume",
      "workspace_status",
    ]);
    expect(tools.find((t) => t.name === "validate_resume").annotations.readOnlyHint).toBe(true);
    expect(tools.find((t) => t.name === "render_pdf").annotations?.readOnlyHint).not.toBe(true);
    expect(tools.find((t) => t.name === "render_pdf").inputSchema.properties.include_source).toMatchObject({ type: "boolean", default: true });
  });

  it("explains the format and gives examples", async () => {
    expect((await call("resume_format")).data).toMatch(/^# The GleamCV resume file/);
    expect((await call("example_resume", { mode: "student" })).data).toMatchObject({ format: "shortlist", resume: { mode: "student" } });
  });

  it("exports plain text, JSON Resume and Word", async () => {
    const text = await call("export_resume", { path: "seed.json", format: "text" });
    expect(text.data).toMatch(/^Jane Doe\n/);
    expect((await call("export_resume", { path: "seed.json", format: "jsonresume" })).data.basics.name).toBe("Jane Doe");
    const out = join(dir, "cv.docx");
    expect((await call("export_resume", { path: "seed.json", format: "docx", out })).data).toMatchObject({ out, format: "docx" });
    expect(readFileSync(out).subarray(0, 2).toString()).toBe("PK");
    expect((await call("export_resume", { path: "seed.json", format: "docx" })).isError).toBe(true); // needs out
    const bad = await call("export_resume", { path: "seed.json", format: "text", out: join(dir, "profile.sh") });
    expect(bad).toMatchObject({ isError: true, data: expect.stringMatching(/must be written to a \.txt file/) });
  });

  it("validates by path (relative to the project) or by object", async () => {
    expect((await call("validate_resume", { path: "seed.json" })).data).toMatchObject({ ok: true, person: "Jane Doe", changes: [] });
    const inline = await call("validate_resume", { resume: { info: { name: "Ada" }, hobbies: ["chess"] } });
    expect(inline.data.changes).toContainEqual({ path: "hobbies", kind: "dropped", from: ["chess"] });
  });

  it("checks a resume before saving: faults first, hints as questions, no score", async () => {
    const { data } = await call("check_resume", { resume: { info: { name: "Ada", email: "ada@example", linkedin: "linkedin.com" }, experience: [{ postname: "Engineer", company: "X", from: "", to: "", expdesc: "Responsible for the build." }] }, path: undefined, pages: 3 });
    expect(data.faults.map((f) => f.rule)).toEqual(expect.arrayContaining(["email", "link", "dates", "pages"]));
    expect(data.hints[0].detail).toMatch(/\?$/);
    expect(JSON.stringify(data)).not.toMatch(/score|%/i);
    expect(data.text).toBeUndefined();
    expect((await call("check_resume", { path: "seed.json", pages: 1 })).data.faults.filter((f) => f.rule === "pages")).toEqual([]);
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
    expect((await call("count_pages", { path: "seed.json" })).data).toEqual({ pages: 1, paper: "a4" });
    expect((await call("fit_to_pages", { path: "seed.json" })).data).toMatchObject({ fits: true, steps: [], theme: {} });
    expect((await call("fit_to_pages", { resume: { info: { name: "A" } }, apply: true })).isError).toBe(true);
    expect((await call("set_page_settings", { resume: { info: { name: "A" } }, settings: { spacing: "compact", paper: "letter" } })).data.changed).toEqual({ spacing: "compact", paper: "letter" });
    expect((await call("set_page_settings", { resume: { info: { name: "A" } }, settings: { spacing: "tiny" } })).isError).toBe(true);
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
    expect(data.site).toBe("https://gleamcv.pages.dev/");
    expect(data.note).toContain(data.site);
    expect(data.review).toBe(false); // no earlier version kept for this file
  });

  it("names the GleamCV website in its server info", () => {
    expect(client.getServerVersion()).toMatchObject({ name: "gleamcv", websiteUrl: "https://gleamcv.pages.dev/" });
  });
});

describe("style ideas", () => {
  it("deals the same hand from the same seed, re-rolls it, and puts a card on a resume file", async () => {
    const first = await call("deal_styles", { seed: "calm-harbour-12", mode: "developer" });
    expect(first.isError).toBe(false);
    expect(first.data.cards.map((c) => c.role)).toEqual(["dealt", "pick", "challenger", "challenger", "usual"]);
    expect((await call("deal_styles", { seed: "calm-harbour-12", mode: "developer" })).data).toEqual(first.data);
    const shown = first.data.cards.filter((c) => c.role !== "usual").map((c) => c.code);
    const again = await call("deal_styles", { seed: "calm-harbour-12", mode: "developer", round: 1, register: "bolder", steer: "warmer, zebra", exclude: shown });
    for (const c of again.data.cards.filter((c) => c.role !== "usual")) expect(shown).not.toContain(c.code);
    expect(again.data.unknown).toEqual(["zebra"]);
    expect((await call("deal_styles", { seed: "a", round: 2 })).data.ask).toMatch(/missing/);
    expect((await call("deal_styles", { register: "louder" })).isError).toBe(true);
    expect((await call("deal_styles")).data.seed).toMatch(/^[a-z]+-[a-z]+-\d+$/);

    const card = first.data.cards[0];
    // apply_style rewrites a file in the resume folder, so it runs against a folder of its own.
    const work = mkdtempSync(join(tmpdir(), "gleamcv-style-"));
    const there = await workspaceClient(work);
    const out = join(work, "styled.json");
    writeFileSync(out, readFileSync(join(fixtures, "seed.json")));
    const written = await there.call("apply_style", { path: "styled.json", card });
    expect(written.isError).toBe(false);
    const theme = JSON.parse(readFileSync(out, "utf8")).theme;
    expect(theme).toMatchObject({ template: card.template, styledFor: card.template, primary: card.primary, fontFamily: card.fontFamily });
    expect(JSON.parse(readFileSync(out, "utf8")).info.name).toBe("Jane Doe");
    expect((await there.call("apply_style", { path: "styled.json", card: { ...card, template: "nope" } })).isError).toBe(true);

    const darker = await there.call("apply_style", { path: "styled.json", card, change: "darker, in a serif" });
    expect(darker.isError).toBe(false);
    const changed = JSON.parse(readFileSync(out, "utf8")).theme;
    expect(changed.primary).not.toBe(card.primary);
    expect(["Source Serif 4 Variable", "Georgia", "IBM Plex Serif", "Literata Variable", "EB Garamond Variable"]).toContain(changed.fontFamily);
    // Each rewrite kept the file it replaced.
    expect((await there.call("list_versions", { file: "styled.json" })).data).toHaveLength(2);
    await there.close();
    rmSync(work, { recursive: true, force: true });
  });
});

describe("gleamcv mcp (stdio)", () => {
  it("speaks MCP over stdin and stdout", async () => {
    const transport = new StdioClientTransport({ command: process.execPath, args: [new URL("../cli.js", import.meta.url).pathname, "mcp"], cwd: fixtures, stderr: "pipe" });
    const stdio = new Client({ name: "stdio-test", version: "1.0.0" });
    await stdio.connect(transport);
    try {
      expect((await stdio.listTools()).tools.length).toBe(27);
      const result = await stdio.callTool({ name: "validate_resume", arguments: { path: "seed.json" } });
      expect(JSON.parse(result.content[0].text)).toMatchObject({ ok: true, person: "Jane Doe" });
    } finally {
      await stdio.close();
    }
  });

  it("keeps the workspace in the folder --dir or GLEAMCV_DIR names, wherever the client starts it", async () => {
    const cli = new URL("../cli.js", import.meta.url).pathname;
    const resume = JSON.parse(readFileSync(join(fixtures, "seed.json"), "utf8"));
    for (const [name, args, env] of [
      ["flag", ["mcp", "--dir", join(dir, "by-flag")], {}],
      ["env", ["mcp"], { GLEAMCV_DIR: join(dir, "by-env") }],
    ]) {
      mkdirSync(join(dir, `by-${name}`), { recursive: true });
      const transport = new StdioClientTransport({ command: process.execPath, args: [cli, ...args], cwd: tmpdir(), env: { ...process.env, ...env }, stderr: "pipe" });
      const stdio = new Client({ name: "stdio-test", version: "1.0.0" });
      await stdio.connect(transport);
      try {
        await stdio.callTool({ name: "save_resume", arguments: { file: "resume.json", resume } });
      } finally {
        await stdio.close();
      }
      expect(existsSync(join(dir, `by-${name}`, "resume.json"))).toBe(true);
    }
  });

  it("refuses a --dir that isn't a folder", () => {
    const run = spawnSync(process.execPath, [new URL("../cli.js", import.meta.url).pathname, "mcp", "--dir", join(dir, "missing")], { encoding: "utf8" });
    expect(run.status).toBe(2);
    expect(run.stderr).toMatch(/isn't a folder/);
  });
});

describe("the workspace tools", () => {
  let ws, wsClient, wsServer;
  beforeAll(async () => {
    ws = mkdtempSync(join(tmpdir(), "gleamcv-mcp-ws-"));
    wsServer = createMcpServer({ cwd: ws });
    wsClient = new Client({ name: "test", version: "1.0.0" });
    const [a, b] = InMemoryTransport.createLinkedPair();
    await Promise.all([wsServer.connect(a), wsClient.connect(b)]);
  });
  afterAll(async () => {
    await wsClient.close();
    await wsServer.close();
    rmSync(ws, { recursive: true, force: true });
  });
  const wsCall = async (name, args = {}) => {
    const result = await wsClient.callTool({ name, arguments: args });
    const text = result.content[0].text;
    return { isError: Boolean(result.isError), data: text.startsWith("{") || text.startsWith("[") ? JSON.parse(text) : text };
  };

  it("saves, tailors, patches, tracks and reports, all inside the workspace", async () => {
    const resume = JSON.parse(readFileSync(join(fixtures, "seed.json"), "utf8"));
    expect((await wsCall("save_resume", { file: "resume.json", resume })).data).toMatchObject({ file: "resume.json", person: "Jane Doe" });
    const copy = (await wsCall("tailor_resume", { from: "resume.json", company: "Acme", role: "PM" })).data;
    expect(copy.file).toBe("resume.acme-pm.json");
    const patched = await wsCall("patch_resume", { file: copy.file, ops: [{ op: "set", path: "theme.template", value: "classic" }] });
    expect(patched.data.changes).toEqual([]);
    expect(patched.data.look).toMatchObject({ template: "classic" });
    expect(patched.data.look.fields).toContain("theme.fontFamily");
    expect((await wsCall("list_versions", { file: copy.file })).data).toHaveLength(1);
    await wsCall("track_application", { company: "Acme", role: "PM", status: "applied", resume: copy.file });
    const status = (await wsCall("workspace_status")).data;
    expect(status.resumes.map((r) => r.file)).toEqual(["resume.acme-pm.json", "resume.json"]);
    expect(status.applications.byStatus.applied).toBe(1);
    expect((await wsCall("list_templates", { all: true })).data.templates.map((t) => t.id)).toContain("classic");
    expect(status.folder).toBe(ws);
    expect(await wsCall("save_resume", { file: "../out.json", resume })).toMatchObject({ isError: true });
  });
});

describe("what an agent is told about the tools", () => {
  it("gives instructions and all four hints on every tool", async () => {
    expect(client.getInstructions()).toMatch(/workspace_status/);
    expect(client.getInstructions()).toMatch(/never invent/);
    const { tools } = await client.listTools();
    expect(tools.length).toBeGreaterThan(20);
    for (const t of tools) {
      expect(t.annotations, t.name).toMatchObject({ readOnlyHint: expect.any(Boolean), destructiveHint: false, idempotentHint: expect.any(Boolean), openWorldHint: false });
    }
    expect(tools.find((t) => t.name === "save_resume").annotations.readOnlyHint).toBe(false);
    expect(tools.find((t) => t.name === "validate_resume").annotations.readOnlyHint).toBe(true);
  });

  it("keeps behaviour rules out of the tool descriptions", async () => {
    const { tools } = await client.listTools();
    for (const t of tools) expect(t.description, t.name).not.toMatch(/\b(always|keep the seed|put that question|you must|never (show|invent))\b/i);
  });

  it("lists a short set of templates, and every one on request", async () => {
    const short = (await call("list_templates")).data;
    expect(short.shown).toBeLessThan(short.total);
    expect(short.total).toBeGreaterThan(100);
    expect(JSON.stringify(short).length).toBeLessThan(5000);
    expect(short.more.daring.split(", ").length).toBeGreaterThan(20); // the others, by id
    const dev = (await call("list_templates", { mode: "developer" })).data;
    expect(dev.templates.length).toBeGreaterThan(0);
    expect(short.templates.map((t) => t.id)).toContain("quiet");
    expect(short.templates.some((t) => t.id === "classic")).toBe(false);
    const all = (await call("list_templates", { all: true })).data;
    expect(all.templates).toHaveLength(all.total);
    expect((await call("list_templates", { layout: "rail" })).data.templates.every((t) => t.id === "rail" || t.layout_of === "rail")).toBe(true);
    expect((await call("list_templates", { layout: "nope" })).isError).toBe(true);
  });

  it("says where files went, as a full path", async () => {
    const out = join(dir, "where.pdf");
    const r = await call("render_pdf", { path: "seed.json", out });
    expect(r.data.path).toBe(out);
    const t = await call("export_resume", { path: "seed.json", format: "text", out: join(dir, "where.txt") });
    expect(t.data.path).toBe(join(dir, "where.txt"));
  }, 60_000);
});

describe("the MCP prompts and resources", () => {
  it("lists the four prompts", async () => {
    const { prompts } = await client.listPrompts();
    expect(prompts.map((p) => p.name).sort()).toEqual(["build_resume", "cover_letter", "review_resume", "tailor_resume"]);
  });

  it("tailor_resume takes the job ad and keeps the rules", async () => {
    const { messages } = await client.getPrompt({ name: "tailor_resume", arguments: { job_ad: "Data engineer, Kafka and SQL" } });
    const text = messages.map((m) => m.content.text).join("\n");
    expect(text).toContain("Data engineer, Kafka and SQL");
    expect(text).toContain("match_job_ad");
    expect(text).toMatch(/never invent/i);
    expect(text).toMatch(/ask before saving/i);
  });

  it("build_resume works without arguments", async () => {
    const { messages } = await client.getPrompt({ name: "build_resume", arguments: {} });
    expect(messages[0].role).toBe("user");
    expect(messages[0].content.text).toContain("resume_format");
  });

  it("serves the file format as a resource", async () => {
    const { resources } = await client.listResources();
    expect(resources.map((r) => r.uri)).toContain("gleamcv://format");
    const { contents } = await client.readResource({ uri: "gleamcv://format" });
    expect(contents[0].mimeType).toBe("text/markdown");
    expect(contents[0].text).toContain("# The GleamCV resume file");
  });
});

describe("share_link", () => {
  it("returns a link for a resume file", async () => {
    const { isError, data } = await call("share_link", { path: "seed.json" });
    expect(isError).toBe(false);
    expect(data.url).toMatch(/#r=[01]/);
    expect(data.note).toMatch(/Anyone with the link/);
  });
});
