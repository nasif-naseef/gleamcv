// "Ask your AI about this" through a live session: one connector (/mcp) and a
// session code, what the person is asking about, and what the page hears back.
import { describe, expect, it } from "vitest";
import worker from "../src/index.js";
import { LiveSession, isSessionId, newSessionId } from "../src/live.js";
import professional from "../../engine/examples/professional.json";

const ORIGIN = "https://gleamcv.pages.dev";
function ctx() {
  const data = new Map();
  return {
    sockets: [],
    data,
    puts: 0,
    storage: {
      get: async (k) => structuredClone(data.get(k)),
      put: async (k, v) => void data.set(k, structuredClone(v)),
      deleteAll: async () => data.clear(),
      setAlarm: async () => {},
      deleteAlarm: async () => {},
    },
    getWebSockets() {
      return this.sockets;
    },
  };
}
function setup() {
  const objects = new Map();
  return {
    LIVE: {
      objects,
      idFromName: (n) => n,
      get: (n) => {
        if (!objects.has(n)) objects.set(n, new LiveSession(ctx(), {}));
        return { fetch: (input, init) => objects.get(n).fetch(new Request(input, init)) };
      },
    },
  };
}
const start = async (env) => {
  const r = await worker.fetch(
    new Request(`${ORIGIN}/api/live`, { method: "POST", headers: { origin: ORIGIN }, body: JSON.stringify({ resume: professional.resume }) }),
    env
  );
  return r.json();
};
const rpc = async (env, method, params, path = "/mcp") => {
  const r = await worker.fetch(
    new Request(`${ORIGIN}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    }),
    env
  );
  return (await r.json()).result;
};
const call = async (env, name, args = {}, path) => {
  const r = await rpc(env, "tools/call", { name, arguments: args }, path);
  return { isError: !!r.isError, text: r.content[0].text, data: r.isError ? null : JSON.parse(r.content[0].text) };
};
// The page's socket, standing in: what it is sent is kept.
const open = (env, id) => {
  const object = env.LIVE.objects.get(id);
  const ws = { sent: [], send: (t) => ws.sent.push(JSON.parse(t)), close() {} };
  object.ctx.sockets.push(ws);
  return { ws, say: (m) => object.webSocketMessage(ws, JSON.stringify(m)), object };
};

describe("the session code", () => {
  it("is 20 characters with nothing easy to misread, and the older 43-character ones still work", () => {
    const code = newSessionId();
    expect(code).toMatch(/^[0-9a-hjkmnp-tv-z]{20}$/);
    expect(new Set(Array.from({ length: 200 }, newSessionId)).size).toBe(200);
    expect(isSessionId(code)).toBe(true);
    expect(isSessionId("A".repeat(43))).toBe(true);
    for (const bad of ["", "a".repeat(19), "a".repeat(21), "i".repeat(20), null, 5]) expect(isSessionId(bad)).toBe(false);
  });

  it("reads and edits the open resume through the one address everybody adds", async () => {
    const env = setup();
    const { id } = await start(env);
    const { tools } = await rpc(env, "tools/list");
    expect(tools.find((t) => t.name === "get_resume").inputSchema.required).toEqual(["session"]);
    expect(tools.find((t) => t.name === "update_resume").inputSchema.required).toContain("session");

    const read = await call(env, "get_resume", { session: id });
    expect(read.data.version).toBe(1);
    const resume = { ...read.data.resume, info: { ...read.data.resume.info, subtitle: "Edited" } };
    expect((await call(env, "update_resume", { session: id, resume, version: 1 })).data).toMatchObject({ ok: true, version: 2 });
    // Typed with capitals or spaces, as a chat may reformat it.
    expect((await call(env, "get_resume", { session: ` ${id.toUpperCase()} ` })).data.resume.info.subtitle).toBe("Edited");
  });

  it("answers a wrong or finished code in words that say what to do, and starts nothing", async () => {
    const env = setup();
    for (const session of ["nope", newSessionId()]) {
      const r = await call(env, "get_resume", { session });
      expect(r.isError).toBe(true);
      expect(r.text).toMatch(/Connect AI/);
    }
    expect([...env.LIVE.objects.values()].every((o) => o.ctx.data.size === 0)).toBe(true);
  });

  it("has no live tools where there are no live sessions", async () => {
    const names = (await rpc({}, "tools/list")).tools.map((t) => t.name);
    expect(names).not.toContain("get_resume");
  });
});

describe("what the person is asking about", () => {
  it("reaches the AI with the resume, and is gone once the AI has edited", async () => {
    const env = setup();
    const { id } = await start(env);
    const page = open(env, id);
    await page.say({ type: "ask", ask: { part: "experience", about: "Senior Product Manager at Acme", want: "Help me write the points." } });
    expect(page.ws.sent.at(-1)).toEqual({ type: "asked", part: "experience" });

    const read = await call(env, "get_resume", { session: id });
    expect(read.data.asking).toEqual({ part: "experience", about: "Senior Product Manager at Acme", want: "Help me write the points." });
    // It does not move the version: an ask is not an edit.
    expect(read.data.version).toBe(1);

    await call(env, "update_resume", { session: id, resume: read.data.resume, version: 1 });
    expect((await call(env, "get_resume", { session: id })).data.asking).toBeUndefined();
  });

  it("ignores an ask that is not short text", async () => {
    const env = setup();
    const { id } = await start(env);
    const page = open(env, id);
    for (const ask of [null, "x", {}, { part: "x".repeat(41), about: "", want: "y" }, { part: "experience", about: "x".repeat(301), want: "y" }, { part: "experience", about: "", want: 5 }])
      await page.say({ type: "ask", ask });
    expect((await call(env, "get_resume", { session: id })).data.asking).toBeUndefined();
  });
});

describe("the page knows whether an AI has really connected", () => {
  it("hears each read and edit, and a page that opens later is told when the last one was", async () => {
    const env = setup();
    const { id, mcp } = await start(env);
    const page = open(env, id);
    await call(env, "get_resume", { session: id });
    expect(page.ws.sent).toContainEqual({ type: "agent", did: "read", at: expect.any(Number) });
    const { version, resume } = (await call(env, "get_resume", {}, new URL(mcp).pathname)).data;
    await call(env, "update_resume", { session: id, resume, version });
    expect(page.ws.sent.map((m) => m.type)).toContain("resume");
    expect(page.ws.sent).toContainEqual({ type: "agent", did: "edit", at: expect.any(Number) });
    expect(page.object.ctx.data.get("session").agent).toEqual(expect.any(Number));
  });
});
