// The origin check and the rate limit on /mcp.
import { describe, expect, it } from "vitest";
import worker from "../src/index.js";
import { clientKey, originAllowed, overLimit } from "../src/guard.js";

const ORIGIN = "https://gleamcv.pages.dev";
const init = { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "1" } } };
const post = (headers = {}, env) =>
  worker.fetch(
    new Request(`${ORIGIN}/mcp`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream", ...headers },
      body: JSON.stringify(init),
    }),
    env
  );
const limiter = (success) => {
  const keys = [];
  return { keys, limit: async ({ key }) => (keys.push(key), { success }) };
};

describe("origin check", () => {
  it("lets through chat apps' servers (no Origin), the server's own origin, chat sites and localhost tools", () => {
    for (const origin of [null, undefined, "", ORIGIN, "https://claude.ai", "https://chatgpt.com", "http://localhost:6274", "http://127.0.0.1:5173"])
      expect(originAllowed(origin, ORIGIN)).toBe(true);
  });

  it("refuses other websites, look-alikes and the null origin", () => {
    for (const origin of ["https://evil.example", "https://claude.ai.evil.example", "http://claude.ai", "null", "file://", "https://localhost.evil.example"])
      expect(originAllowed(origin, ORIGIN)).toBe(false);
  });

  it("takes extra origins from ALLOWED_ORIGINS", () => {
    expect(originAllowed("https://mine.example", ORIGIN, " https://a.example, https://mine.example ")).toBe(true);
    expect(originAllowed("https://other.example", ORIGIN, "https://mine.example")).toBe(false);
  });

  it("answers 403 to a POST from another website, before doing any work", async () => {
    const response = await post({ origin: "https://evil.example" });
    expect(response.status).toBe(403);
    expect((await response.json()).error.message).toMatch(/Origin not allowed/);
  });

  it("serves a POST with no Origin or an allowed one", async () => {
    expect((await post()).status).toBe(200);
    expect((await post({ origin: "https://claude.ai" })).status).toBe(200);
  });
});

describe("rate limit", () => {
  it("counts by the caller's IP address", async () => {
    const env = { MCP_LIMITER: limiter(true) };
    expect((await post({ "cf-connecting-ip": "203.0.113.7" }, env)).status).toBe(200);
    expect(env.MCP_LIMITER.keys).toEqual(["203.0.113.7"]);
  });

  it("uses the copy of the address the website's function sends only when cf-connecting-ip is missing", async () => {
    const at = (headers) => new Request(`${ORIGIN}/mcp`, { method: "POST", headers });
    expect(clientKey(at({ "cf-connecting-ip": "203.0.113.7", "x-gleamcv-client-ip": "198.51.100.1" }))).toBe("203.0.113.7");
    expect(clientKey(at({ "x-gleamcv-client-ip": "198.51.100.1" }))).toBe("198.51.100.1");
    expect(clientKey(at({}))).toBe("unknown");
    const env = { MCP_LIMITER: limiter(true) };
    await post({ "x-gleamcv-client-ip": "198.51.100.1" }, env);
    expect(env.MCP_LIMITER.keys).toEqual(["198.51.100.1"]);
  });

  it("answers 429 with Retry-After when over the limit", async () => {
    const response = await post({ "cf-connecting-ip": "203.0.113.7" }, { MCP_LIMITER: limiter(false) });
    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("60");
  });

  it("lets requests through without the binding or when the limiter fails", async () => {
    const request = new Request(`${ORIGIN}/mcp`, { method: "POST" });
    expect(await overLimit({}, request)).toBe(false);
    expect(await overLimit({ MCP_LIMITER: { limit: async () => { throw new Error("down"); } } }, request)).toBe(false);
  });
});

describe("the old Worker address and the new home", () => {
  const OLD = "https://shortlist-resume-mcp.shortlist-resume.workers.dev";
  const env = { SITE_ORIGIN: ORIGIN, ALLOWED_ORIGINS: ORIGIN };
  const at = (url, init) => worker.fetch(new Request(url, init), env);
  const rpcAt = (base, headers = {}) =>
    at(`${base}/mcp`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream", ...headers },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "share_link", arguments: { resume: { info: { name: "Ada" } } } } }),
    });

  it("keeps /mcp working on the old address, and hands out links to the home", async () => {
    const response = await rpcAt(OLD);
    expect(response.status).toBe(200);
    const link = JSON.parse((await response.json()).result.content[0].text).url;
    expect(link.startsWith(`${ORIGIN}/#r=`)).toBe(true);
  });

  it("takes a browser request whose Origin is the home even when it arrives at the old address", async () => {
    expect((await rpcAt(OLD, { origin: ORIGIN })).status).toBe(200);
    expect((await rpcAt(OLD, { origin: "https://evil.example" })).status).toBe(403);
  });

  it("describes the server with the address it was reached at", async () => {
    const page = await (await at(`${ORIGIN}/mcp`, { headers: { accept: "text/html" } })).text();
    expect(page).toContain(`Endpoint: ${ORIGIN}/mcp`);
  });
});
