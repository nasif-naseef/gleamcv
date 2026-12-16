// The live session's socket, against a stand-in WebSocket and a moving clock.
// The server decides when a session is over (it says "ended"); a socket that
// never opens only means the server can't be reached for now.
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { useLiveSession } from "./live";
import { emptyResume } from "./model";

const KEY = "main";
const SAVED_KEY = `shortlist:live:${KEY}`;
const SESSION = { id: "a".repeat(43), mcp: `https://shortlist.example/mcp/s/${"a".repeat(43)}` };
let sockets;

class FakeSocket {
  constructor(url) {
    this.url = url;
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
  // The connection refused, or answered 404 or 429 before the upgrade: closed, never opened.
  refuse() {
    this.refused = true;
    this.readyState = 3;
    this.emit("close");
  }
  drop() {
    this.readyState = 3;
    this.emit("close");
  }
  send() {}
  close() {
    this.readyState = 3;
  }
}

const resume = emptyResume();
const session = () => renderHook(() => useLiveSession({ key: KEY, resume, onAgentEdit: vi.fn() }));
const saved = () => sessionStorage.getItem(SAVED_KEY);

// Refuses every socket as soon as it is made, a second at a time, until the
// hook gives up. Returns the seconds that took. The session must never be
// called ended on the way, and its address must stay saved.
function refuseUntilUnreachable(result, limit = 120) {
  let seconds = 0;
  while (result.current.status !== "unreachable" && seconds <= limit) {
    const ws = sockets.at(-1);
    if (!ws.refused) act(() => ws.refuse());
    expect(result.current.status).not.toBe("ended");
    expect(saved()).not.toBeNull();
    act(() => vi.advanceTimersByTime(1000));
    seconds += 1;
  }
  return seconds;
}

beforeEach(() => {
  vi.useFakeTimers();
  sessionStorage.clear();
  sessionStorage.setItem(SAVED_KEY, JSON.stringify(SESSION));
  sockets = [];
  vi.stubGlobal("WebSocket", FakeSocket);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("a socket that closes before it opens", () => {
  test("is retried for about a minute, then the session shows as unreachable with its address kept", () => {
    const { result } = session();
    expect(sockets).toHaveLength(1);
    const seconds = refuseUntilUnreachable(result);
    expect(result.current.status).toBe("unreachable");
    expect(seconds).toBeGreaterThanOrEqual(45);
    expect(seconds).toBeLessThanOrEqual(75);
    expect(JSON.parse(saved())).toEqual(SESSION);
    expect(result.current).toMatchObject(SESSION);
    // It has stopped trying.
    const made = sockets.length;
    act(() => vi.advanceTimersByTime(10 * 60 * 1000));
    expect(sockets).toHaveLength(made);
  });

  test("backs off, so a server that is down isn't asked every second", () => {
    const { result } = session();
    refuseUntilUnreachable(result);
    expect(sockets.length).toBeGreaterThan(3);
    expect(sockets.length).toBeLessThan(12);
  });

  test("goes live again when a retry opens, with the same address", () => {
    const { result } = session();
    act(() => sockets[0].refuse());
    act(() => vi.advanceTimersByTime(30_000));
    expect(sockets).toHaveLength(2);
    act(() => sockets[1].refuse());
    act(() => vi.advanceTimersByTime(30_000));
    act(() => sockets.at(-1).open());
    expect(result.current).toMatchObject({ status: "live", ...SESSION });
    expect(JSON.parse(saved())).toEqual(SESSION);
  });

  test("gets a fresh minute after the socket has been open and drops", () => {
    const { result } = session();
    act(() => sockets[0].open());
    act(() => sockets[0].drop());
    expect(result.current.status).toBe("starting");
    act(() => vi.advanceTimersByTime(30_000));
    const seconds = refuseUntilUnreachable(result);
    expect(seconds).toBeGreaterThanOrEqual(45);
  });

  test("is tried again by a reload, which keeps the address while the server is away", () => {
    const first = session();
    refuseUntilUnreachable(first.result);
    first.unmount();
    sockets = [];
    const { result } = session();
    expect(result.current.status).toBe("starting");
    expect(sockets).toHaveLength(1);
    act(() => sockets[0].open());
    expect(result.current.status).toBe("live");
  });

  test("is not retried once the page has closed it on purpose", () => {
    const { unmount } = session();
    unmount();
    act(() => sockets[0].refuse());
    act(() => vi.advanceTimersByTime(5 * 60 * 1000));
    expect(sockets).toHaveLength(1);
  });

  test("is not retried by a page that has gone while it waited", () => {
    const { unmount } = session();
    act(() => sockets[0].refuse());
    unmount();
    act(() => vi.advanceTimersByTime(5 * 60 * 1000));
    expect(sockets).toHaveLength(1);
  });
});

describe("only the server ends a session", () => {
  test("its ended message ends it, forgets the address and stops reconnecting", () => {
    const { result } = session();
    act(() => sockets[0].open());
    act(() => sockets[0].receive({ type: "ended" }));
    act(() => sockets[0].drop());
    expect(result.current.status).toBe("ended");
    expect(saved()).toBeNull();
    act(() => vi.advanceTimersByTime(5 * 60 * 1000));
    expect(sockets).toHaveLength(1);
  });

  test("says why when the server gave a reason", () => {
    const { result } = session();
    act(() => sockets[0].open());
    act(() => sockets[0].receive({ type: "ended", reason: "expired" }));
    expect(result.current).toMatchObject({ status: "ended", reason: "expired" });
  });
});
