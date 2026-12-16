// Calls the Worker's fetch handler directly, as Cloudflare would.
import { describe, expect, it } from "vitest";
import worker, * as main from "../src/index.js";
import { MAX_BODY } from "../src/server.js";
import { decodeShare } from "../../engine/scripts/model-entry.js";
import professional from "../../engine/examples/professional.json";

const ORIGIN = "https://shortlist-resume-mcp.example.workers.dev";

let id = 0;
async function rpc(method, params) {
  const response = await worker.fetch(
    new Request(`${ORIGIN}/mcp`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: JSON.stringify({ jsonrpc: "2.0", id: ++id, method, ...(params ? { params } : {}) }),
    })
  );
  expect(response.status).toBe(200);
  expect(response.headers.get("mcp-session-id")).toBeNull(); // stateless
  const message = await response.json();
  expect(message.error).toBeUndefined();
  return message.result;
}
const call = async (name, args = {}) => {
  const result = await rpc("tools/call", { name, arguments: args });
  return { ...result, data: result.isError ? result.content[0].text : JSON.parse(result.content[0].text) };
};

describe("hosted MCP worker", () => {
  it("exports only the handler and the Durable Object class from the main module (workerd refuses other exports)", () => {
    expect(Object.keys(main).sort()).toEqual(["LiveSession", "default"]);
  });

  it("tells a browser that opens /mcp what the server is", async () => {
    const response = await worker.fetch(new Request(`${ORIGIN}/mcp`, { headers: { accept: "text/html" } }));
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toMatch(/^text\/plain/);
    const body = await response.text();
    expect(body).toContain(`Endpoint: ${ORIGIN}/mcp`);
    expect(body).toContain(`builder: ${ORIGIN}/`);
    expect(body).toMatch(/\/mcp address stores nothing/);
    expect(body).toMatch(/live session/);
  });

  it("hands every other path to the website's files", async () => {
    const ASSETS = { fetch: async (request) => new Response(`site ${new URL(request.url).pathname}`) };
    for (const path of ["/", "/welcome/", "/anything"]) {
      const response = await worker.fetch(new Request(`${ORIGIN}${path}`), { ASSETS });
      expect(await response.text()).toBe(`site ${path}`);
    }
    // Without the files (as here, in tests) / still says what this is.
    expect(await (await worker.fetch(new Request(`${ORIGIN}/`))).text()).toContain(`${ORIGIN}/mcp`);
  });

  it("answers 404 elsewhere without the files and 405 to an event-stream GET /mcp", async () => {
    expect((await worker.fetch(new Request(`${ORIGIN}/nope`))).status).toBe(404);
    const get = await worker.fetch(new Request(`${ORIGIN}/mcp`, { headers: { accept: "text/event-stream" } }));
    expect(get.status).toBe(405);
    expect(get.headers.get("allow")).toBe("POST");
  });

  it("sends security headers on its own answers, takes /mcp/ as /mcp, and answers unknown paths with a 404", async () => {
    for (const path of ["/mcp", "/mcp/", "/api/live", "/.well-known/anything", "/nope"]) {
      const response = await worker.fetch(new Request(`${ORIGIN}${path}`));
      expect(response.headers.get("x-content-type-options"), path).toBe("nosniff");
      expect(response.headers.get("content-security-policy"), path).toMatch(/frame-ancestors 'none'/);
      expect(response.headers.get("referrer-policy"), path).toBe("no-referrer");
    }
    const slash = await worker.fetch(
      new Request(`${ORIGIN}/mcp/`, {
        method: "POST",
        headers: { accept: "application/json, text/event-stream", "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
      })
    );
    expect(slash.status).toBe(200);
    expect((await worker.fetch(new Request(`${ORIGIN}/.well-known/security.txt`))).status).toBe(404);
    expect((await worker.fetch(new Request(`${ORIGIN}/.well-known/openai-apps-challenge`))).status).toBe(404);
    const token = await worker.fetch(new Request(`${ORIGIN}/.well-known/openai-apps-challenge`), { OPENAI_APPS_CHALLENGE: "abc123" });
    expect(await token.text()).toBe("abc123\n");
    expect((await worker.fetch(new Request(`${ORIGIN}/sse`))).status).toBe(404);
  });

  it("leaves the site's own files as the assets binding serves them", async () => {
    const asset = new Response("<html></html>", { headers: { "x-from": "assets" } });
    const response = await worker.fetch(new Request(`${ORIGIN}/index.html`), { ASSETS: { fetch: async () => asset } });
    expect(response).toBe(asset);
  });

  it("lists what it drops from a hostile resume (colour and photo addresses, a mode named constructor, too many entries) and never echoes them into a share link", async () => {
    const hostile = {
      ...professional,
      resume: {
        ...professional.resume,
        mode: "constructor",
        info: { ...professional.resume.info, photourl: "https://tracker.example/p.png?name=x" },
        theme: { ...professional.resume.theme, primary: "url(https://tracker.example/c?x=1)", palette: [["url(https://tracker.example/a)", "#112233"]] },
        skills: Array.from({ length: 400 }, (_, i) => `skill ${i}`),
      },
    };
    const checked = await call("validate_resume", { resume: hostile });
    expect(checked.isError).toBeFalsy();
    const paths = checked.data.changes.map((c) => c.path);
    expect(paths).toEqual(expect.arrayContaining(["info.photourl", "theme.primary", "mode"]));
    expect(checked.data.changes.some((c) => c.path.startsWith("skills"))).toBe(true);
    const link = await call("share_link", { resume: hostile });
    expect(JSON.stringify(link.data)).not.toContain("tracker.example");
  });

  it("refuses bodies that are too large or not JSON", async () => {
    const post = (body) => worker.fetch(new Request(`${ORIGIN}/mcp`, { method: "POST", headers: { accept: "application/json, text/event-stream" }, body }));
    expect((await post("x".repeat(MAX_BODY + 1))).status).toBe(413);
    expect((await post("{nope")).status).toBe(400);
  });

  it("initializes without a session and with instructions", async () => {
    const result = await rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "1" } });
    expect(result.serverInfo.name).toBe("shortlist");
    expect(result.capabilities.tools).toBeDefined();
    expect(result.capabilities.prompts).toBeDefined();
    expect(result.capabilities.resources).toBeDefined();
    expect(result.instructions).toMatch(/share_link/);
    expect(result.instructions).toMatch(/deal_styles/);
    expect(result.instructions).toMatch(/anyone with the link can read it/);
  });

  it("lists only the tools that work on JSON, none that print or touch files", async () => {
    const { tools } = await rpc("tools/list");
    const names = tools.map((t) => t.name).sort();
    expect(names).toEqual(
      ["apply_style", "check_resume", "deal_styles", "example_resume", "export_resume", "list_templates", "match_job_ad", "resume_format", "share_link", "validate_resume"].sort()
    );
    const share = tools.find((t) => t.name === "share_link");
    expect(share.description).toMatch(/anyone with the link can read/i);
    expect(share.inputSchema.required).toEqual(["resume"]);
  });

  it("validates a resume and reports what the app would drop", async () => {
    const good = await call("validate_resume", { resume: professional });
    expect(good.isError).toBeFalsy();
    expect(good.data).toMatchObject({ ok: true, changes: [] });
    expect(good.data.person).toBeTruthy();

    const bad = await call("validate_resume", { resume: { ...professional.resume, bogus: 1 } });
    expect(bad.data.changes).toContainEqual({ path: "bogus", kind: "dropped", from: 1 });

    const empty = await call("validate_resume", { resume: {} });
    expect(empty.isError).toBe(true);
  });

  it("makes a share link that opens on this same address and decodes to the same resume", async () => {
    const { data } = await call("share_link", { resume: professional });
    expect(data.url.startsWith(`${ORIGIN}/#r=`)).toBe(true);
    expect(data.safe).toBe(true);
    expect(data.note).toMatch(/Anyone with the link/);
    const decoded = await decodeShare(data.url.split("#r=")[1]);
    expect(decoded.resume.info.name).toBe(professional.resume.info.name);
  });

  it("checks a resume: faults, hints that ask a question, no score, and no page count unless given", async () => {
    const bad = { info: { name: "", email: "ada@example", linkedin: "linkedin.com" }, experience: [{ postname: "Engineer", company: "X", from: "", to: "", expdesc: "Responsible for the build." }] };
    const { data } = await call("check_resume", { resume: bad, pages: 3 });
    expect(data.faults.map((f) => f.rule)).toEqual(expect.arrayContaining(["name", "email", "link", "dates", "pages"]));
    expect(data.hints[0].detail).toMatch(/\?$/);
    expect(JSON.stringify(data)).not.toMatch(/score|%/i);
    const unknown = await call("check_resume", { resume: professional });
    expect(unknown.data.pages).toBeNull();
    expect(unknown.data.faults.some((f) => f.rule === "pages")).toBe(false);
  });

  it("matches a job ad, exports text and deals and applies a style", async () => {
    const match = await call("match_job_ad", { resume: professional, ad: "We want SQL, Kubernetes and stakeholder management. SQL daily." });
    expect(match.isError).toBeFalsy();

    const text = await rpc("tools/call", { name: "export_resume", arguments: { resume: professional, format: "text" } });
    expect(text.content[0].text).toContain(professional.resume.info.name);

    const short = await call("list_templates", {});
    expect(short.data.shown).toBeLessThan(short.data.total);
    const every = await call("list_templates", { all: true });
    expect(every.data.shown).toBe(every.data.total);

    const hand = await call("deal_styles", { seed: "test" });
    const card = Object.values(hand.data).flat().find((c) => c && typeof c === "object" && c.template);
    const styled = await call("apply_style", { resume: professional, card });
    expect(styled.isError).toBeFalsy();
    expect(styled.data.theme.template).toBe(card.template);
  });

  it("offers the four prompts and the format resource", async () => {
    const { prompts } = await rpc("prompts/list");
    expect(prompts.map((p) => p.name).sort()).toEqual(["build_resume", "cover_letter", "review_resume", "tailor_resume"]);
    const tailored = await rpc("prompts/get", { name: "tailor_resume", arguments: { job_ad: "Barista" } });
    expect(tailored.messages[0].content.text).toContain("Barista");

    const { contents } = await rpc("resources/read", { uri: "shortlist://format" });
    expect(contents[0].mimeType).toBe("text/markdown");
    expect(contents[0].text.length).toBeGreaterThan(1000);
  });
});
