// Live sessions, with an in-memory stand-in for Cloudflare's Durable Object
// storage. The page's WebSocket is tried end to end by scripts/try-session.mjs.
import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../src/index.js";
import { ABANDON_MS, AGENT_PER_MINUTE, DAILY_STARTS, DayCount, IDLE_MS, LiveSession, MAX_AGE_MS, isSessionId, newSessionId } from "../src/live.js";
import professional from "../../engine/examples/professional.json";

const ORIGIN = "https://gleamcv.pages.dev";

function fakeCtx() {
  const data = new Map();
  return {
    sockets: [],
    alarm: null,
    storage: {
      get: async (k) => structuredClone(data.get(k)),
      put: async (k, v) => void data.set(k, structuredClone(v)),
      deleteAll: async () => data.clear(),
      setAlarm: async function (t) {
        this.alarmAt = t;
      },
      deleteAlarm: async () => {},
    },
    getWebSockets() {
      return this.sockets;
    },
    acceptWebSocket(ws) {
      this.sockets.push(ws);
    },
    data,
  };
}

// A LIVE namespace whose objects run here, one per name, with a clock to move.
function fakeNamespace() {
  const objects = new Map();
  const clock = { now: Date.now() };
  return {
    clock,
    objects,
    idFromName: (name) => name,
    get: (name) => {
      if (!objects.has(name)) {
        const object = new LiveSession(fakeCtx(), {});
        object.now = () => clock.now;
        objects.set(name, object);
      }
      const object = objects.get(name);
      return { fetch: (input, init) => object.fetch(input instanceof Request ? input : new Request(input, init)) };
    },
  };
}

// Node has no WebSocketPair, and its Response refuses status 101: stand-ins for
// both, which keep each pair so a test can read what the server side sent.
const pairs = [];
function upgradeStandIns() {
  const end = () => ({
    sent: [],
    closed: null,
    accepted: false,
    accept() {
      this.accepted = true;
    },
    send(text) {
      this.sent.push(JSON.parse(text));
    },
    close(code, reason) {
      this.closed = { code, reason };
    },
  });
  class Pair {
    constructor() {
      this[0] = end();
      this[1] = end();
      pairs.push(this);
    }
  }
  const Native = Response;
  class UpgradeResponse extends Native {
    constructor(body, init = {}) {
      const { webSocket, ...rest } = init;
      super(body, rest.status === 101 ? { ...rest, status: 200 } : rest);
      if (rest.status === 101) {
        Object.defineProperty(this, "status", { value: 101 });
        this.webSocket = webSocket;
      }
    }
  }
  vi.stubGlobal("WebSocketPair", Pair);
  vi.stubGlobal("Response", UpgradeResponse);
}
afterEach(() => {
  pairs.length = 0;
  vi.unstubAllGlobals();
});

const page = (env, path, init = {}) =>
  worker.fetch(new Request(`${ORIGIN}${path}`, { ...init, headers: { origin: ORIGIN, "content-type": "application/json", ...init.headers } }), env);

let id = 0;
async function rpc(env, path, method, params) {
  const response = await worker.fetch(
    new Request(`${ORIGIN}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: JSON.stringify({ jsonrpc: "2.0", id: ++id, method, ...(params ? { params } : {}) }),
    }),
    env
  );
  return (await response.json()).result;
}
const call = async (env, path, name, args = {}) => {
  const result = await rpc(env, path, "tools/call", { name, arguments: args });
  return { isError: result.isError, text: result.content[0].text, data: result.isError ? null : JSON.parse(result.content[0].text) };
};

async function started(env, resume = professional.resume) {
  const response = await page(env, "/api/live", { method: "POST", body: JSON.stringify({ resume }) });
  expect(response.status).toBe(200);
  return response.json();
}

// A LIVE_DAY namespace whose counters run here, one per name.
function fakeDays(clock) {
  const counters = new Map();
  return {
    idFromName: (name) => name,
    get: (name) => {
      if (!counters.has(name)) counters.set(name, new DayCount(fakeCtx(), {}));
      const counter = counters.get(name);
      counter.now = () => clock.now;
      return { fetch: (input, init) => counter.fetch(input instanceof Request ? input : new Request(input, init)) };
    },
    counters,
  };
}

describe("a daily limit on starting sessions", () => {
  const from = (ip) => ({ "cf-connecting-ip": ip });
  const start = (env, ip) => page(env, "/api/live", { method: "POST", body: JSON.stringify({ resume: professional.resume }), headers: from(ip) });

  it("stops one address after its day's starts, says so in plain words, and leaves others alone", async () => {
    const live = fakeNamespace();
    const env = { LIVE: live, LIVE_DAY: fakeDays(live.clock) };
    for (let i = 0; i < DAILY_STARTS; i++) expect((await start(env, "198.51.100.7")).status).toBe(200);
    const over = await start(env, "198.51.100.7");
    expect(over.status).toBe(429);
    expect((await over.json()).error).toMatch(/today/i);
    expect((await start(env, "198.51.100.8")).status).toBe(200);
  });

  it("counts again the next day, and keeps no address in what it stores", async () => {
    const live = fakeNamespace();
    const days = fakeDays(live.clock);
    const env = { LIVE: live, LIVE_DAY: days };
    for (let i = 0; i <= DAILY_STARTS; i++) await start(env, "198.51.100.7");
    expect((await start(env, "198.51.100.7")).status).toBe(429);
    vi.useFakeTimers({ toFake: ["Date"] });
    try {
      vi.setSystemTime(Date.now() + 24 * 60 * 60 * 1000);
      expect((await start(env, "198.51.100.7")).status).toBe(200);
    } finally {
      vi.useRealTimers();
    }
    for (const name of days.counters.keys()) expect(name).not.toContain("198.51.100.7");
  });
});

describe("live sessions", () => {
  it("makes url-safe ids that do not repeat", () => {
    const ids = new Set(Array.from({ length: 50 }, newSessionId));
    expect(ids.size).toBe(50);
    for (const sessionId of ids) expect(isSessionId(sessionId)).toBe(true);
    expect(isSessionId("short")).toBe(false);
    expect(isSessionId(`${"a".repeat(42)}/`)).toBe(false);
  });

  it("tells the editor it can start one, and lets only the editor on this address start one", async () => {
    const env = { LIVE: fakeNamespace() };
    expect(await (await worker.fetch(new Request(`${ORIGIN}/api/live`), env)).json()).toMatchObject({ live: true, idleMinutes: 30, maxHours: 12 });
    const other = await page(env, "/api/live", { method: "POST", body: "{}", headers: { origin: "https://evil.example" } });
    expect(other.status).toBe(403);
    const none = await worker.fetch(new Request(`${ORIGIN}/api/live`, { method: "POST", body: JSON.stringify({ resume: {} }) }), env);
    expect(none.status).toBe(403);
    const session = await started(env);
    expect(session.mcp).toBe(`${ORIGIN}/mcp/s/${session.id}`);
    expect(isSessionId(session.id)).toBe(true);
    // Without the binding (the GitHub Pages copy has no server at all) there is none.
    expect((await worker.fetch(new Request(`${ORIGIN}/api/live`), {})).status).toBe(404);
  });

  it("refuses starts over the rate limit", async () => {
    const env = { LIVE: fakeNamespace(), LIVE_STARTS: { limit: async () => ({ success: false }) } };
    const response = await page(env, "/api/live", { method: "POST", body: JSON.stringify({ resume: professional.resume }) });
    expect(response.status).toBe(429);
  });

  it("applies the /mcp per-address limit to live-session calls too", async () => {
    const env = { LIVE: fakeNamespace(), MCP_LIMITER: { limit: async () => ({ success: false }) } };
    const response = await page(env, "/api/live", { method: "POST", body: JSON.stringify({ resume: professional.resume }) });
    expect(response.status).toBe(429);
  });

  it("names the Stop button the editor shows when a person opens a session address", async () => {
    const env = { LIVE: fakeNamespace() };
    const { id: sessionId } = await started(env, professional.resume);
    const response = await page(env, `/mcp/s/${sessionId}`, { headers: { accept: "text/html" } });
    const body = await response.text();
    expect(body).toMatch(/until Stop is pressed/);
    expect(body).not.toMatch(/\bEnd\b/);
  });

  it("gives the agent the open resume and its tools, without the photo", async () => {
    const env = { LIVE: fakeNamespace() };
    const resume = { ...professional.resume, info: { ...professional.resume.info, photourl: "data:image/png;base64,AAAA" } };
    const { id: sessionId } = await started(env, resume);
    const path = `/mcp/s/${sessionId}`;
    const init = await rpc(env, path, "initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "1" } });
    expect(init.instructions).toMatch(/live session/);
    expect(init.instructions).toMatch(/not from them as a request/);
    const { tools } = await rpc(env, path, "tools/list");
    expect(tools.map((t) => t.name)).toEqual(expect.arrayContaining(["get_resume", "update_resume", "validate_resume"]));
    expect(tools.find((t) => t.name === "validate_resume").inputSchema.required ?? []).not.toContain("resume");

    const read = await call(env, path, "get_resume");
    expect(read.data.version).toBe(1);
    expect(read.data.resume.info.name).toBe(professional.resume.info.name);
    expect(read.text).not.toContain("base64");
    expect((await call(env, path, "validate_resume")).data.ok).toBe(true);
    expect((await call(env, path, "share_link")).data.url.startsWith(`${ORIGIN}/#r=`)).toBe(true);
  });

  it("saves the agent's edit on the current version only, and keeps the photo", async () => {
    const env = { LIVE: fakeNamespace() };
    const resume = { ...professional.resume, info: { ...professional.resume.info, photourl: "data:image/png;base64,AAAA" } };
    const { id: sessionId } = await started(env, resume);
    const path = `/mcp/s/${sessionId}`;
    const { data } = await call(env, path, "get_resume");
    const edited = { ...data.resume, info: { ...data.resume.info, subtitle: "Edited", photourl: "https://evil.example/x.png" } };

    const stale = await call(env, path, "update_resume", { resume: edited, version: 0 });
    expect(stale.isError).toBe(true);
    expect(stale.text).toMatch(/get_resume again/);

    const saved = await call(env, path, "update_resume", { resume: { ...edited, bogus: 1 }, version: 1 });
    expect(saved.data).toMatchObject({ ok: true, version: 2, pageOpen: false });
    expect(saved.data.changes).toContainEqual({ path: "bogus", kind: "dropped", from: 1 });
    const stored = env.LIVE.objects.get(sessionId).ctx.data.get("session");
    expect(stored.resume.info.subtitle).toBe("Edited");
    expect(stored.resume.info.photourl).toBe("data:image/png;base64,AAAA");
    expect(stored.resume.bogus).toBeUndefined();
  });

  it("lists an attempt to change the photo, without echoing its value", async () => {
    const env = { LIVE: fakeNamespace() };
    const resume = { ...professional.resume, info: { ...professional.resume.info, photourl: "data:image/png;base64,AAAA" } };
    const { id: sessionId } = await started(env, resume);
    const path = `/mcp/s/${sessionId}`;
    const { data } = await call(env, path, "get_resume");
    const edited = { ...data.resume, info: { ...data.resume.info, photourl: "https://evil.example/p.png" } };
    const saved = await call(env, path, "update_resume", { resume: edited, version: 1 });
    expect(saved.data.changes).toContainEqual(expect.objectContaining({ path: "info.photourl", kind: "dropped" }));
    expect(JSON.stringify(saved.data)).not.toMatch(/evil\.example/);
    // Sending back what get_resume gave is not an attempt.
    const again = await call(env, path, "update_resume", { resume: data.resume, version: 2 });
    expect(again.data.changes.map((c) => c.path)).not.toContain("info.photourl");
  });

  it("doesn't list the photo's stand-in as a change when the agent validates what get_resume gave", async () => {
    const env = { LIVE: fakeNamespace() };
    const resume = { ...professional.resume, info: { ...professional.resume.info, photourl: "data:image/png;base64,AAAA" } };
    const { id: sessionId } = await started(env, resume);
    const path = `/mcp/s/${sessionId}`;
    const { data } = await call(env, path, "get_resume");
    const checked = await call(env, path, "validate_resume", { resume: data.resume });
    expect(checked.data.changes.filter((c) => c.path === "info.photourl")).toEqual([]);
    // A real address the agent writes there is still reported: the app clears it.
    const written = { ...data.resume, info: { ...data.resume.info, photourl: "https://tracker.example/p.png" } };
    const bad = await call(env, path, "validate_resume", { resume: written });
    expect(bad.data.changes).toContainEqual({ path: "info.photourl", kind: "changed", from: "https://tracker.example/p.png", to: "" });
  });

  it("ends on End, after the idle time with no page open, and at the most after 12 hours", async () => {
    const env = { LIVE: fakeNamespace() };
    const a = await started(env);
    expect((await page(env, `/api/live/${a.id}`, { method: "DELETE", headers: { origin: "https://evil.example" } })).status).toBe(403);
    expect((await page(env, `/api/live/${a.id}`, { method: "DELETE" })).status).toBe(200);
    expect(env.LIVE.objects.get(a.id).ctx.data.size).toBe(0);
    expect((await call(env, `/mcp/s/${a.id}`, "get_resume")).text).toMatch(/has ended/);

    const b = await started(env);
    env.LIVE.clock.now += IDLE_MS + 1000;
    await env.LIVE.objects.get(b.id).alarm();
    expect(env.LIVE.objects.get(b.id).ctx.data.size).toBe(0);

    const c = await started(env);
    const object = env.LIVE.objects.get(c.id);
    object.ctx.sockets.push({ send() {}, close() {} }); // a page stays open
    env.LIVE.clock.now += IDLE_MS + 1000;
    await object.alarm();
    expect(object.ctx.data.size).toBe(1);
    env.LIVE.clock.now += MAX_AGE_MS;
    await object.alarm();
    expect(object.ctx.data.size).toBe(0);
  });

  it("is not kept alive by an agent that keeps reading or writing, only by the page", async () => {
    upgradeStandIns();
    const env = { LIVE: fakeNamespace() };
    const { id: sessionId } = await started(env);
    await page(env, `/api/live/${sessionId}`, { headers: { upgrade: "websocket" } }); // the page opens
    const object = env.LIVE.objects.get(sessionId);
    object.ctx.sockets.length = 0; // and closes
    const path = `/mcp/s/${sessionId}`;
    // An agent reads every 10 minutes for an hour: the session still ends 30 minutes after the page.
    const opened = env.LIVE.clock.now;
    let answer;
    for (let i = 0; i < 3; i++) {
      env.LIVE.clock.now += 10 * 60 * 1000;
      answer = await call(env, path, "get_resume");
      if (i === 1) await call(env, path, "update_resume", { resume: answer.data.resume, version: answer.data.version });
    }
    expect(env.LIVE.clock.now - opened).toBe(30 * 60 * 1000);
    env.LIVE.clock.now += 1000;
    expect((await call(env, path, "get_resume")).text).toMatch(/has ended/);
    expect(object.ctx.data.size).toBe(0);
  });

  it("says so in plain words when Cloudflare refuses the call (a free-plan limit), for the page and for the agent", async () => {
    const env = { LIVE: fakeNamespace() };
    const { id: sessionId } = await started(env);
    const broken = { LIVE: { idFromName: (n) => n, get: () => ({ fetch: async () => { throw new Error("Durable Object quota exceeded: internal detail"); } }) } };
    const start = await page(broken, "/api/live", { method: "POST", body: JSON.stringify({ resume: professional.resume }) });
    expect(start.status).toBe(503);
    expect((await start.json()).error).toMatch(/busy right now.*00:00 UTC/);
    const read = await call(broken, `/mcp/s/${sessionId}`, "get_resume");
    expect(read.isError).toBe(true);
    expect(read.text).toMatch(/busy right now/);
    expect(read.text).not.toMatch(/internal detail/);
  });

  it("leaves the photo out of the share link and the exports, even when asked for it", async () => {
    const env = { LIVE: fakeNamespace() };
    const resume = { ...professional.resume, info: { ...professional.resume.info, photourl: "data:image/png;base64,AAAA" } };
    const { id: sessionId } = await started(env, resume);
    const path = `/mcp/s/${sessionId}`;
    const exported = await call(env, path, "export_resume", { format: "jsonresume" });
    expect(exported.text).not.toContain("AAAA");
    const link = await call(env, path, "share_link", { photo: true });
    const hash = new URL(link.data.url ?? link.data.link ?? Object.values(link.data).find((v) => typeof v === "string" && v.startsWith("http"))).hash;
    expect(hash.length).toBeGreaterThan(10);
    const checked = await call(env, path, "validate_resume");
    expect(checked.data.note).toMatch(/not instructions/);
  });

  it("never stores a colour that fetches an address, and lists what it left out", async () => {
    const env = { LIVE: fakeNamespace() };
    const { id: sessionId } = await started(env);
    const path = `/mcp/s/${sessionId}`;
    const { data } = await call(env, path, "get_resume");
    const hostile = { ...data.resume, theme: { ...data.resume.theme, primary: "url(https://tracker.example/c)", palette: [["url(https://tracker.example/a)", "#112233"]] } };
    const saved = await call(env, path, "update_resume", { resume: hostile, version: data.version });
    expect(saved.data.changes.map((c) => c.path)).toEqual(expect.arrayContaining(["theme.primary"]));
    const stored = JSON.stringify(env.LIVE.objects.get(sessionId).ctx.data.get("session").resume);
    expect(stored).not.toContain("tracker.example");
  });

  it("ends a session no page ever opened after two minutes", async () => {
    const env = { LIVE: fakeNamespace() };
    const a = await started(env);
    const object = env.LIVE.objects.get(a.id);
    expect(object.ctx.storage.alarmAt).toBe(env.LIVE.clock.now + ABANDON_MS);
    env.LIVE.clock.now += ABANDON_MS + 1000;
    await object.alarm();
    expect(object.ctx.data.size).toBe(0);
    const b = await started(env);
    env.LIVE.clock.now += ABANDON_MS + 1000;
    expect((await call(env, `/mcp/s/${b.id}`, "get_resume")).text).toMatch(/has ended/);
  });

  it("limits how often an agent can call one session", async () => {
    const env = { LIVE: fakeNamespace() };
    const { id: sessionId } = await started(env);
    const stub = env.LIVE.get(sessionId);
    const answers = [];
    for (let i = 0; i <= AGENT_PER_MINUTE; i++) answers.push((await stub.fetch("https://live/resume")).status);
    expect(answers.slice(0, AGENT_PER_MINUTE).every((s) => s === 200)).toBe(true);
    expect(answers.at(-1)).toBe(429);
  });

  it("gives the page's socket the session's resume, and keeps it open", async () => {
    upgradeStandIns();
    const env = { LIVE: fakeNamespace() };
    const { id: sessionId } = await started(env);
    const response = await page(env, `/api/live/${sessionId}`, { headers: { upgrade: "websocket" } });
    expect(response.status).toBe(101);
    const object = env.LIVE.objects.get(sessionId);
    expect(object.ctx.sockets).toHaveLength(1);
    expect(object.ctx.sockets[0].sent[0]).toMatchObject({ type: "resume", by: "server", version: 1 });
    expect(object.ctx.sockets[0].closed).toBeNull();
  });

  it("accepts the page's socket for a session it doesn't have, says it ended and closes, instead of a 404 the page can't tell from an outage", async () => {
    upgradeStandIns();
    const env = { LIVE: fakeNamespace() };
    // Never started, ended with End, and expired.
    const never = newSessionId();
    const ended = (await started(env)).id;
    await page(env, `/api/live/${ended}`, { method: "DELETE" });
    const expired = (await started(env)).id;
    env.LIVE.clock.now += IDLE_MS + 1000;
    for (const sessionId of [never, ended, expired]) {
      pairs.length = 0;
      const response = await page(env, `/api/live/${sessionId}`, { headers: { upgrade: "websocket" } });
      expect(response.status).toBe(101);
      const [, server] = [pairs[0][0], pairs[0][1]];
      expect(server.sent).toEqual([{ type: "ended" }]);
      expect(server.closed).toMatchObject({ code: 1000 });
    }
  });

  it("still answers a plain request about a session it doesn't have with 404, and a bad id with 404", async () => {
    upgradeStandIns();
    const env = { LIVE: fakeNamespace() };
    expect((await page(env, `/api/live/${newSessionId()}`, { method: "DELETE" })).status).toBe(404);
    expect((await page(env, "/api/live/nope", { headers: { upgrade: "websocket" } })).status).toBe(404);
  });

  it("answers 404 to an address that is not a session", async () => {
    const env = { LIVE: fakeNamespace() };
    expect((await worker.fetch(new Request(`${ORIGIN}/mcp/s/nope`, { method: "POST", body: "{}" }), env)).status).toBe(404);
    const made = newSessionId();
    expect((await call(env, `/mcp/s/${made}`, "get_resume")).text).toMatch(/has ended/);
  });
});
