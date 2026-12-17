// The website's Pages project (../pages): the function that hands /mcp, /api and
// /.well-known to this Worker, and the files that say which paths run it.
import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { proxy } from "../../pages/proxy.js";
import worker from "../src/index.js";

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const json = (path) => JSON.parse(read(path).replace(/^\s*\/\/.*$/gm, ""));
const HOME = "https://gleamcv.pages.dev";

describe("the Pages function", () => {
  it("passes the request on as it came, with the same address, and adds a copy of the caller's", async () => {
    let seen;
    const env = { MCP: { fetch: async (request) => ((seen = request), new Response("ok")) } };
    const request = new Request(`${HOME}/api/live`, { method: "POST", body: "{}", headers: { origin: HOME, "cf-connecting-ip": "203.0.113.7", "x-gleamcv-client-ip": "6.6.6.6" } });
    expect((await proxy({ request, env })).status).toBe(200);
    expect(seen.url).toBe(`${HOME}/api/live`);
    expect(seen.method).toBe("POST");
    expect(seen.headers.get("origin")).toBe(HOME);
    expect(seen.headers.get("cf-connecting-ip")).toBe("203.0.113.7");
    expect(seen.headers.get("x-gleamcv-client-ip")).toBe("203.0.113.7"); // a caller's own copy is replaced
    expect(await seen.text()).toBe("{}");
  });

  it("sends a header a caller made up on to nowhere when there is no address to copy", async () => {
    let seen;
    const env = { MCP: { fetch: async (request) => ((seen = request), new Response("ok")) } };
    await proxy({ request: new Request(`${HOME}/mcp`, { headers: { "x-gleamcv-client-ip": "6.6.6.6" } }), env });
    expect(seen.headers.get("x-gleamcv-client-ip")).toBeNull();
  });

  it("returns a WebSocket upgrade answer untouched", async () => {
    const answer = new Response(null, { status: 200 });
    const env = { MCP: { fetch: async () => answer } };
    expect(await proxy({ request: new Request(`${HOME}/api/live/x`, { headers: { upgrade: "websocket" } }), env })).toBe(answer);
  });

  it("says so in words, with a 503, when the Worker is missing or fails", async () => {
    const missing = await proxy({ request: new Request(`${HOME}/mcp`), env: {} });
    expect(missing.status).toBe(503);
    const down = await proxy({ request: new Request(`${HOME}/mcp`), env: { MCP: { fetch: async () => { throw new Error("secret detail"); } } } });
    expect(down.status).toBe(503);
    expect(await down.text()).not.toContain("secret detail");
  });

  it("works end to end with the real Worker behind it, sharing one live session through the home address", async () => {
    const env = { MCP: { fetch: (request) => worker.fetch(request, { SITE_ORIGIN: HOME, ALLOWED_ORIGINS: HOME }) } };
    const answer = await proxy({ env, request: new Request(`${HOME}/mcp`, { headers: { accept: "text/html" } }) });
    expect(await answer.text()).toContain(`Endpoint: ${HOME}/mcp`);
    const wrong = await proxy({ env, request: new Request(`${HOME}/mcp`, { method: "POST", headers: { origin: "https://evil.example" }, body: "{}" }) });
    expect(wrong.status).toBe(403);
  });
});

describe("what runs code on the website", () => {
  const rules = json("app/public/_routes.json");
  const worker_ = json("hosted/wrangler.jsonc");

  it("is the paths the Worker takes first, nothing else", () => {
    expect(rules.version).toBe(1);
    expect(rules.exclude).toEqual([]);
    expect([...rules.include].sort()).toEqual([...worker_.assets.run_worker_first].sort());
    expect(rules.include.length).toBeLessThanOrEqual(100);
    expect(rules.include.every((rule) => rule.length <= 100)).toBe(true);
  });

  it("has a function file for each of those paths", () => {
    for (const dir of ["mcp", "api", ".well-known"]) expect(existsSync(new URL(`../../pages/functions/${dir}/[[path]].js`, import.meta.url)), dir).toBe(true);
  });

  it("binds the Worker by the name wrangler deploys it under, and serves the app's build", () => {
    const pages = json("pages/wrangler.jsonc");
    expect(pages.name).toBe("gleamcv");
    expect(pages.pages_build_output_dir).toBe("../build");
    expect(pages.services).toEqual([{ binding: "MCP", service: worker_.name }]);
    expect(worker_.vars.SITE_ORIGIN).toBe(HOME);
  });

  it("keeps the site's headers Pages-safe: few rules, short lines, no API headers copied from the browser's defaults", () => {
    const headers = read("app/public/_headers");
    const rules = headers.split("\n").filter((line) => /^\S/.test(line) && !line.startsWith("#"));
    expect(rules.length).toBeLessThanOrEqual(100);
    expect(Math.max(...headers.split("\n").map((l) => l.length))).toBeLessThan(2000);
    // Pages adds Access-Control-Allow-Origin: * to static files unless this line removes it.
    expect(headers).toMatch(/^\s+! Access-Control-Allow-Origin$/m);
    expect(existsSync(new URL("../../app/public/_redirects", import.meta.url))).toBe(false);
  });
});
