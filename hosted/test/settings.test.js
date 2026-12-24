// set_page_settings in a live session: the engine's tool, on the resume the person has open, with
// the same settings, values and refusals as the editor's Look screen (app/src/resume/settings.js).
import { describe, expect, it } from "vitest";
import worker from "../src/index.js";
import { LiveSession } from "../src/live.js";
import { PAGE_SETTINGS } from "../../app/src/resume/settings.js";
import { normalizeResume } from "../../app/src/resume/model.js";
import professional from "../../engine/examples/professional.json";

const ORIGIN = "https://gleamcv.pages.dev";
function ctx() {
  const data = new Map();
  return {
    sockets: [],
    data,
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
const PHOTO = "data:image/png;base64,AAAA";
const start = async (env, theme = {}) => {
  const resume = { ...professional.resume, info: { ...professional.resume.info, photourl: PHOTO }, theme: { ...professional.resume.theme, ...theme } };
  const r = await worker.fetch(new Request(`${ORIGIN}/api/live`, { method: "POST", headers: { origin: ORIGIN }, body: JSON.stringify({ resume }) }), env);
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
  return r.json();
};
// A refused call may come back as a tool error or as a JSON-RPC error; both count as refused.
const call = async (env, args, path) => {
  const { result, error } = await rpc(env, "tools/call", { name: "set_page_settings", arguments: args }, path);
  if (error) return { isError: true, text: error.message, data: null };
  return { isError: !!result.isError, text: result.content[0].text, data: result.isError ? null : JSON.parse(result.content[0].text) };
};
const stored = (env, id) => env.LIVE.objects.get(id).ctx.data.get("session");

describe("set_page_settings in a live session", () => {
  it("is listed with one field per page setting, worded from the Look screen's list, and only where there are live sessions", async () => {
    const { tools } = (await rpc(setup(), "tools/list")).result;
    const tool = tools.find((t) => t.name === "set_page_settings");
    expect(tool.inputSchema.required).toEqual(expect.arrayContaining(["session", "settings"]));
    const fields = tool.inputSchema.properties.settings.properties;
    expect(Object.keys(fields).sort()).toEqual(Object.keys(PAGE_SETTINGS).sort());
    for (const [key, s] of Object.entries(PAGE_SETTINGS)) expect(fields[key].enum.sort()).toEqual([...s.values].sort());
    for (const word of ["compact (tight)", "relaxed (roomy)", "hidden (off)", "letter (us letter)", "9.5pt"]) expect(tool.description).toContain(word);
    expect((await rpc({}, "tools/list")).result.tools.map((t) => t.name)).not.toContain("set_page_settings");
  });

  it("changes the open resume's settings and nothing else, keeps the photo, and the page hears it as the agent's change", async () => {
    const env = setup();
    const { id } = await start(env, { template: "quiet" });
    const before = stored(env, id).resume;
    const ws = { sent: [], send: (t) => ws.sent.push(JSON.parse(t)), close() {} };
    env.LIVE.objects.get(id).ctx.sockets.push(ws);

    const saved = await call(env, { session: id, settings: { spacing: "compact", paper: "letter" } });
    expect(saved.data).toEqual({ ok: true, version: 2, pageOpen: true, changed: { spacing: "compact", paper: "letter" } });
    const after = stored(env, id).resume;
    expect(after.theme).toEqual({ ...normalizeResume(before).theme, spacing: "compact", paper: "letter" });
    expect(after.theme.template).toBe("quiet");
    expect(after.info.photourl).toBe(PHOTO);
    expect(after.info.name).toBe(before.info.name);
    expect(ws.sent.find((m) => m.type === "resume")).toMatchObject({ by: "agent", version: 2 });
  });

  it("writes nothing when the settings are already so", async () => {
    const env = setup();
    const { id } = await start(env, { spacing: "compact" });
    const same = await call(env, { session: id, settings: { spacing: "compact" } });
    expect(same.data).toEqual({ ok: true, version: 1, changed: {} });
    expect(stored(env, id).version).toBe(1);
  });

  it("refuses what the Look screen doesn't offer, and leaves the resume as it was", async () => {
    const env = setup();
    const { id } = await start(env, { template: "hallmark" });
    const small = await call(env, { session: id, settings: { size: "small" } });
    expect(small.isError).toBe(true);
    expect(small.text).toMatch(/under 9\.5pt/);
    expect((await call(env, { session: id, settings: { spacing: "tiny" } })).isError).toBe(true);
    expect((await call(env, { session: id, settings: { colour: "red" } })).isError).toBe(true);
    expect(stored(env, id).version).toBe(1);
    // The sizes it does offer still go through.
    expect((await call(env, { session: id, settings: { size: "large" } })).data.changed).toEqual({ size: "large" });
  });

  it("needs no session code on the session's own address, and refuses a wrong code on the general one", async () => {
    const env = setup();
    const { id } = await start(env);
    const { tools } = (await rpc(env, "tools/list", undefined, `/mcp/s/${id}`)).result;
    expect(tools.find((t) => t.name === "set_page_settings").inputSchema.required).toEqual(["settings"]);
    expect((await call(env, { settings: { align: "center" } }, `/mcp/s/${id}`)).data.changed).toEqual({ align: "center" });
    const wrong = await call(env, { session: "nope", settings: { align: "left" } });
    expect(wrong.isError).toBe(true);
    expect(wrong.text).toMatch(/Connect AI/);
  });
});
