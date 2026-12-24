// A live session's resume behind the storage interface (src/store.js). The end-to-end version checks, through
// the MCP tools and the page's socket, are in live.test.js.
import { describe, expect, it, vi } from "vitest";
import { RESUME_KEY, sessionStore } from "../src/store.js";
import { LiveSession } from "../src/live.js";

const session = () => ({ resume: { info: { name: "Jane" } }, version: 1, created: 0, active: 0 });

describe("a live session as a store", () => {
  it("loads the resume with its version, and lists its one key", () => {
    const store = sessionStore(session());
    expect(store.load(RESUME_KEY)).toEqual({ value: { info: { name: "Jane" } }, version: 1 });
    expect(store.load("jobs:v1")).toBeNull();
    expect(store.list()).toEqual([RESUME_KEY]);
    expect(sessionStore(null).load(RESUME_KEY)).toBeNull();
    expect(sessionStore(null).list()).toEqual([]);
  });

  it("saves over the version it was read at, and counts the save in the record", () => {
    const record = session();
    const store = sessionStore(record);
    expect(store.save(RESUME_KEY, { info: { name: "Jo" } }, { version: 1 })).toEqual({ ok: true, version: 2 });
    expect(record).toMatchObject({ resume: { info: { name: "Jo" } }, version: 2, created: 0, active: 0 });
  });

  it("refuses a save over an older version, or none, and keeps the record as it was", () => {
    const record = session();
    const store = sessionStore(record);
    for (const version of [0, 2, null, "1"]) {
      expect(store.save(RESUME_KEY, { info: { name: "Late" } }, { version })).toEqual({
        ok: false,
        stale: { version: 1, value: { info: { name: "Jane" } } },
      });
    }
    expect(record).toEqual(session());
  });

  it("writes over whatever is there when the save names no version (the page's own edits)", () => {
    const record = session();
    record.version = 7;
    expect(sessionStore(record).save(RESUME_KEY, { info: { name: "Typed" } })).toEqual({ ok: true, version: 8 });
    expect(record.resume.info.name).toBe("Typed");
  });

  it("keeps no other key", () => {
    const record = session();
    expect(sessionStore(record).save("jobs:v1", [], { version: 1 })).toMatchObject({ ok: false });
    expect(record).toEqual(session());
  });

  it("tells a watcher of each save until it stops", () => {
    const store = sessionStore(session());
    const heard = vi.fn();
    const stop = store.watch(RESUME_KEY, heard);
    store.save(RESUME_KEY, { info: { name: "A" } }, { version: 1 });
    stop();
    store.save(RESUME_KEY, { info: { name: "B" } });
    expect(heard).toHaveBeenCalledTimes(1);
    expect(heard).toHaveBeenCalledWith({ value: { info: { name: "A" } }, version: 2 });
    expect(store.watch("other", heard)).toBeTypeOf("function");
  });
});

describe("the Durable Object's edits go through it", () => {
  // Enough of Cloudflare's object context for the agent's calls (no page is open).
  const object = () => {
    const data = new Map();
    const ctx = {
      storage: {
        get: async (k) => structuredClone(data.get(k)),
        put: async (k, v) => void data.set(k, structuredClone(v)),
        setAlarm: async () => {},
      },
      getWebSockets: () => [],
      data,
    };
    return new LiveSession(ctx, {});
  };
  const put = (live, body) =>
    live.fetch(new Request("https://live/resume", { method: "PUT", body: JSON.stringify(body), headers: { "content-type": "application/json" } }));

  it("saves the agent's edit on the version it read, and refuses one on an older version or none", async () => {
    const live = object();
    await live.fetch(new Request("https://live/start", { method: "POST", body: JSON.stringify({ resume: { info: { name: "Jane" } } }) }));
    expect((await put(live, { resume: { info: { name: "Old" } }, version: 0 })).status).toBe(409);
    expect((await put(live, { resume: { info: { name: "None" } } })).status).toBe(409);
    expect(live.ctx.data.get("session")).toMatchObject({ resume: { info: { name: "Jane" } }, version: 1 });
    const saved = await put(live, { resume: { info: { name: "Jo" } }, version: 1 });
    expect(await saved.json()).toMatchObject({ ok: true, version: 2 });
    expect(live.ctx.data.get("session")).toMatchObject({ resume: { info: { name: "Jo" } }, version: 2 });
    const stale = await put(live, { resume: { info: { name: "Late" } }, version: 1 });
    expect(stale.status).toBe(409);
    expect((await stale.json()).error).toMatch(/changed since version 1 \(it is at version 2\)/);
  });
});
