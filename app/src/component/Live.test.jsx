import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import Homepage from "./Homepage";
import LiveDialog from "./LiveDialog";
import { PROBE_HOURS, liveAvailable, resetLiveProbe } from "../resume/live";

const ID = "a".repeat(43);
const MCP = `https://shortlist.example/mcp/s/${ID}`;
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
  resetLiveProbe();
  sockets = [];
  requests = [];
  vi.stubGlobal("WebSocket", FakeSocket);
});
afterEach(() => vi.unstubAllGlobals());

const nameInput = () => document.querySelector('input[autocomplete="name"]');

async function startSession(user) {
  await user.click(await screen.findByRole("button", { name: /connect your ai/i }));
  await user.click(screen.getByRole("button", { name: /start a live session/i }));
  await vi.waitFor(() => expect(sockets).toHaveLength(1));
  act(() => sockets[0].open());
  return sockets[0];
}

test("no button where the server offers no live sessions", async () => {
  serve({ live: false });
  render(<Homepage />);
  await vi.waitFor(() => expect(requests.some((r) => r.url.endsWith("/api/live"))).toBe(true));
  expect(screen.queryByRole("button", { name: /connect your ai/i })).toBeNull();
});

test("starts a session with the open resume and shows the personal address and the privacy note", async () => {
  serve();
  const user = userEvent.setup();
  render(<Homepage />);
  await user.type(nameInput(), "Ada Lovelace");
  await startSession(user);
  const post = requests.find((r) => r.method === "POST");
  expect(JSON.parse(post.body).resume.info.name).toBe("Ada Lovelace");
  expect(sockets[0].url).toBe(new URL(`api/live/${ID}`, document.baseURI).href.replace(/^http/, "ws"));
  expect(screen.getByDisplayValue(MCP)).toBeInTheDocument();
  expect(screen.getByText(/claude mcp add --transport http shortlist/)).toBeInTheDocument();
  expect(screen.getByRole("note")).toHaveTextContent(/kept on Shortlist's server.*deleted when you press End, 30 minutes after you close this page, or after 12 hours/);
  expect(screen.getByRole("button", { name: /ai connected/i })).toBeInTheDocument();
});

test("an agent's edit shows up as a change to keep or undo", async () => {
  serve();
  const user = userEvent.setup();
  render(<Homepage />);
  await user.type(nameInput(), "Ada Byron");
  const ws = await startSession(user);
  await user.click(screen.getByRole("button", { name: "Close" }));
  const current = JSON.parse(requests.find((r) => r.method === "POST").body).resume;
  act(() => ws.receive({ type: "resume", by: "agent", version: 3, resume: { ...current, info: { ...current.info, name: "Ada Lovelace" } } }));
  expect(nameInput()).toHaveValue("Ada Lovelace");
  expect(await screen.findByRole("region", { name: /to review/i })).toBeInTheDocument();
  // Applying the agent's edit sends nothing back.
  await new Promise((r) => setTimeout(r, 900));
  expect(ws.sent).toHaveLength(0);
});

test("typing on the page goes to the session at once, then at a limited pace", async () => {
  serve();
  const user = userEvent.setup();
  render(<Homepage />);
  const ws = await startSession(user);
  await user.click(screen.getByRole("button", { name: "Close" }));
  await user.type(nameInput(), "Grace");
  await vi.waitFor(() => expect(ws.sent.at(-1)).toMatchObject({ resume: { info: { name: "Grace" } } }), { timeout: 3000 });
  expect(ws.sent.length).toBeLessThan(4);
  expect(ws.sent.at(-1)).toMatchObject({ type: "update", resume: { info: { name: "Grace" } } });
});

test("End deletes the session; an ended session says so", async () => {
  serve();
  const user = userEvent.setup();
  render(<Homepage />);
  const ws = await startSession(user);
  await user.click(screen.getByRole("button", { name: /end session/i }));
  expect(requests.some((r) => r.method === "DELETE" && r.url.endsWith(`/api/live/${ID}`))).toBe(true);
  expect(screen.getByRole("button", { name: /start a live session/i })).toBeInTheDocument();
  expect(sessionStorage.length).toBe(0);
  expect(ws.readyState).toBe(3);
});

test("a session the page can't reach says so, keeps its address and doesn't offer a new one", () => {
  render(<LiveDialog live={{ status: "unreachable", id: ID, mcp: MCP, start: vi.fn(), end: vi.fn() }} onClose={vi.fn()} />);
  expect(screen.getByText(/can't reach the session.*reload this page to try again/i)).toBeInTheDocument();
  expect(screen.getByDisplayValue(MCP)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /start a live session/i })).toBeNull();
  expect(screen.queryByText(/last session ended/i)).toBeNull();
});

test("the availability check is kept for hours, not asked on every load; a busy server is asked again", async () => {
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

test("when the server is out of its allowance the dialog says so in plain words", async () => {
  serve();
  const user = userEvent.setup();
  render(<Homepage />);
  await user.click(await screen.findByRole("button", { name: /connect your ai/i }));
  fetch.mockImplementation(async () => new Response("<html>Error 1027</html>", { status: 500 }));
  await user.click(screen.getByRole("button", { name: /start a live session/i }));
  expect(await screen.findByRole("alert")).toHaveTextContent(/busy right now.*editor itself still works/i);
});
