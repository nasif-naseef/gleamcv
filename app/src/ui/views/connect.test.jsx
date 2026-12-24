import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PROBE_HOURS, liveAvailable, resetLiveProbe } from "../../resume/live";
import { mount, sampleResume, seed } from "../testing";

// Connect your AI, in the editor as a person uses it: a live session over a fake socket and a fake server.
const ID = "a".repeat(20);
const MCP = `https://gleam.example/mcp/s/${ID}`;
let sockets;
let requests;

class FakeSocket {
  constructor(url) {
    this.url = url;
    this.sent = [];
    this.listeners = {};
    this.readyState = 0;
    sockets.push(this);
  }
  addEventListener(type, fn) {
    (this.listeners[type] ??= []).push(fn);
  }
  emit(type, event = {}) {
    for (const fn of this.listeners[type] ?? []) fn(event);
  }
  open() {
    this.readyState = 1;
    this.emit("open");
  }
  receive(message) {
    this.emit("message", { data: JSON.stringify(message) });
  }
  send(text) {
    this.sent.push(JSON.parse(text));
  }
  close() {
    this.readyState = 3;
  }
}

function serve({ live = true } = {}) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url, init = {}) => {
      const method = init.method || "GET";
      requests.push({ url: String(url), method, body: init.body });
      if (!live) return new Response("Not found", { status: 404 });
      if (method === "GET") return Response.json({ live: true, idleMinutes: 30, maxHours: 12 });
      if (method === "POST") return Response.json({ id: ID, mcp: MCP, idleMinutes: 30, maxHours: 12 });
      return Response.json({ ok: true });
    })
  );
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState(null, "", "/");
  resetLiveProbe();
  sockets = [];
  requests = [];
  vi.stubGlobal("WebSocket", FakeSocket);
});
afterEach(() => vi.unstubAllGlobals());

async function startSession(user) {
  await user.click(await screen.findByRole("button", { name: "Start a session" }));
  await vi.waitFor(() => expect(sockets).toHaveLength(1));
  act(() => sockets[0].open());
  return sockets[0];
}

describe("Connect your AI", () => {
  it("offers no session where the server has none", async () => {
    serve({ live: false });
    mount({ initial: { view: "connect" } });
    await screen.findByText("Not on this copy");
    expect(screen.queryByRole("button", { name: "Start a session" })).toBeNull();
  });

  it("starts a session with the open resume and shows the one address, the message with its code, and what is stored", async () => {
    serve();
    seed({ ...sampleResume, info: { ...sampleResume.info, name: "Ada Lovelace" } });
    const user = userEvent.setup();
    mount({ initial: { view: "connect" } });
    await startSession(user);
    const post = requests.find((r) => r.method === "POST");
    expect(JSON.parse(post.body).resume.info.name).toBe("Ada Lovelace");
    expect(sockets[0].url).toBe(new URL(`api/live/${ID}`, document.baseURI).href.replace(/^http/, "ws"));
    expect(screen.getByLabelText("GleamCV's address")).toHaveValue("https://gleam.example/mcp");
    expect(screen.getByLabelText("The message for your AI").value).toContain(`session code: ${ID}`);
    expect(screen.getByText("claude mcp add --scope user --transport http gleamcv https://gleam.example/mcp")).toBeInTheDocument();
    const add = new URL(screen.getByRole("link", { name: /^Add to Claude/, hidden: true }).href);
    expect(add.origin + add.pathname).toBe("https://claude.ai/customize/connectors");
    expect(Object.fromEntries(add.searchParams)).toEqual({ modal: "add-custom-connector", connectorName: "GleamCV", connectorUrl: "https://gleam.example/mcp" });
    // The message goes along to the apps that take one; Copilot cannot have the connector, so it is not offered.
    expect(new URL(screen.getByRole("link", { name: /^Claude/ }).href).searchParams.get("q")).toContain(ID);
    expect(screen.queryByRole("link", { name: /^Copilot/ })).toBeNull();
    expect(screen.getByText(/deleted when you press Stop, 30 minutes after you close this page, or after 12 hours/)).toBeInTheDocument();
    expect(await screen.findByText(/^Ready\. Waiting for your AI/)).toHaveAttribute("data-state", "live");
  });

  it("says connected only once an AI has come, and when it last did something", async () => {
    serve();
    const user = userEvent.setup();
    mount({ initial: { view: "connect" } });
    const ws = await startSession(user);
    expect(screen.queryByText(/is connected/)).toBeNull();
    act(() => ws.receive({ type: "agent", did: "read", at: 1 }));
    expect(screen.getByText(/^Your AI is connected\. It last opened this resume at/)).toBeInTheDocument();
    act(() => ws.receive({ type: "agent", did: "edit", at: 2 }));
    expect(screen.getByText(/It last changed this resume at/)).toBeInTheDocument();
  });

  it("passes on what the person was asking about when they came from a part", async () => {
    serve();
    const user = userEvent.setup();
    const ask = { part: "skills", about: "the skills on my resume", want: "Ask me." };
    mount({ initial: { view: "connect", params: { ask } } });
    const ws = await startSession(user);
    expect(ws.sent).toContainEqual({ type: "ask", ask });
    expect(screen.getByLabelText("The message for your AI").value).toContain("the skills on my resume");
  });

  it("shows an agent's edit as a change to keep or undo, and sends nothing back for it", async () => {
    serve();
    seed({ ...sampleResume, info: { ...sampleResume.info, name: "Ada Byron" } });
    const user = userEvent.setup();
    mount({ initial: { view: "connect" } });
    const ws = await startSession(user);
    const current = JSON.parse(requests.find((r) => r.method === "POST").body).resume;
    act(() => ws.receive({ type: "resume", by: "agent", version: 3, resume: { ...current, info: { ...current.info, name: "Ada Lovelace" } } }));
    expect(await screen.findByText("1 change is waiting for you.")).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("resume:v2")).info.name).toBe("Ada Lovelace");
    await new Promise((r) => setTimeout(r, 900));
    expect(ws.sent).toHaveLength(0);
    await user.click(screen.getByRole("button", { name: "Review them" }));
    expect(await screen.findByText("About you › name changed")).toBeInTheDocument();
  });

  it("offers an agent's edit in the undo toast, and Undo takes back that edit and ends its review", async () => {
    serve();
    seed({ ...sampleResume, info: { ...sampleResume.info, name: "Ada Byron" } });
    const user = userEvent.setup();
    mount({ initial: { view: "connect" } });
    const ws = await startSession(user);
    const current = JSON.parse(requests.find((r) => r.method === "POST").body).resume;
    act(() => ws.receive({ type: "resume", by: "agent", version: 3, resume: { ...current, info: { ...current.info, name: "Ada Lovelace" } } }));
    expect(await screen.findByText("Your AI changed About you › name")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Undo" }));
    await waitFor(() => expect(JSON.parse(localStorage.getItem("resume:v2")).info.name).toBe("Ada Byron"));
    await waitFor(() => expect(screen.queryByText("1 change is waiting for you.")).toBeNull());
    // The undo is offered in turn: Undo again puts the agent's edit back.
    await user.click(await screen.findByRole("button", { name: "Undo" }));
    await waitFor(() => expect(JSON.parse(localStorage.getItem("resume:v2")).info.name).toBe("Ada Lovelace"));
  });

  it("sends typing to the session at once, then at a limited pace", async () => {
    serve();
    const user = userEvent.setup();
    mount({ initial: { view: "connect" } });
    const ws = await startSession(user);
    await user.click(screen.getByRole("button", { name: "Back to my resume" }));
    await user.click(await screen.findByRole("button", { name: /About you/ }));
    await user.type(await screen.findByLabelText("Your name"), "Grace");
    await vi.waitFor(() => expect(ws.sent.at(-1)).toMatchObject({ resume: { info: { name: "Grace" } } }), { timeout: 3000 });
    expect(ws.sent.length).toBeLessThan(4);
    expect(ws.sent.at(-1)).toMatchObject({ type: "update", resume: { info: { name: "Grace" } } });
  });

  it("deletes the session when it is stopped, and offers a new one", async () => {
    serve();
    const user = userEvent.setup();
    mount({ initial: { view: "connect" } });
    const ws = await startSession(user);
    await user.click(screen.getByRole("button", { name: "Stop the session" }));
    expect(requests.some((r) => r.method === "DELETE" && r.url.endsWith(`/api/live/${ID}`))).toBe(true);
    expect(await screen.findByRole("button", { name: "Start a session" })).toBeInTheDocument();
    expect(sessionStorage.length).toBe(0);
    expect(ws.readyState).toBe(3);
  });

  it("says the session is stopped only once the server has deleted it, and lets the person try again", async () => {
    serve();
    const user = userEvent.setup();
    mount({ initial: { view: "connect" } });
    await startSession(user);
    const answer = fetch.getMockImplementation();
    let down = true;
    fetch.mockImplementation(async (url, init = {}) => {
      if (init.method === "DELETE" && down) throw new TypeError("Failed to fetch");
      return answer(url, init);
    });
    await user.click(screen.getByRole("button", { name: "Stop the session" }));
    expect(screen.queryByRole("button", { name: "Start a session" })).toBeNull();
    expect(await screen.findByText(/could not be stopped/i, {}, { timeout: 5000 })).toBeInTheDocument();
    expect(sessionStorage.length).toBe(1);
    down = false;
    await user.click(screen.getByRole("button", { name: "Stop the session" }));
    expect(await screen.findByRole("button", { name: "Start a session" })).toBeInTheDocument();
    expect(sessionStorage.length).toBe(0);
  });

  it("says so when the session cannot be reached, keeps its address and offers no new one", async () => {
    serve();
    const user = userEvent.setup();
    mount({ initial: { view: "connect" } });
    const ws = await startSession(user);
    // The socket drops and stays away for the whole retry time (about a minute).
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      let last = ws;
      for (let i = 0; i < 12 && !screen.queryByText(/Cannot reach the session/); i += 1) {
        act(() => last.emit("close", {}));
        await act(async () => vi.advanceTimersByTimeAsync(31_000));
        last = sockets.at(-1);
      }
    } finally {
      vi.useRealTimers();
    }
    expect(await screen.findByText(/Cannot reach the session/)).toBeInTheDocument();
    expect(screen.getByText(/Reload this page to try again/)).toBeInTheDocument();
    expect(screen.getByLabelText("The message for your AI").value).toContain(ID);
    expect(screen.queryByRole("button", { name: "Start a session" })).toBeNull();
    expect(screen.queryByText(/last session ended/i)).toBeNull();
  });

  it("says in plain words when the server is out of its allowance", async () => {
    serve();
    const user = userEvent.setup();
    mount({ initial: { view: "connect" } });
    await screen.findByRole("button", { name: "Start a session" });
    fetch.mockImplementation(async () => new Response("<html>Error 1027</html>", { status: 500 }));
    await user.click(screen.getByRole("button", { name: "Start a session" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/busy right now.*editor itself still works/i);
  });
});

describe("the availability check", () => {
  it("is kept for hours, not asked on every load, and a busy server is asked again", async () => {
    const answers = [{ ok: true, json: async () => ({ live: true }) }, { ok: false, status: 429 }, { ok: true, json: async () => ({ live: true }) }];
    const fetcher = vi.fn(async () => answers.shift());
    const t0 = 1_000_000_000_000;
    expect(await liveAvailable(fetcher, t0)).toEqual({ live: true });
    resetLiveProbe();
    expect(await liveAvailable(fetcher, t0 + 3600_000)).toEqual({ live: true });
    expect(fetcher).toHaveBeenCalledTimes(1);
    resetLiveProbe();
    localStorage.clear();
    expect(await liveAvailable(fetcher, t0)).toBeNull(); // 429: not kept
    resetLiveProbe();
    expect(await liveAvailable(fetcher, t0 + 1000)).toEqual({ live: true });
    expect(fetcher).toHaveBeenCalledTimes(3);
    resetLiveProbe();
    await liveAvailable(fetcher, t0 + (PROBE_HOURS + 1) * 3600_000);
    expect(fetcher).toHaveBeenCalledTimes(4);
  });
});
