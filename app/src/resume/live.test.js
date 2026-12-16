// The live session's socket, against a stand-in WebSocket and a moving clock.
// The server decides when a session is over (it says "ended"); a socket that
// never opens only means the server can't be reached for now.
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { SEND_DELAY, useLiveSession } from "./live";
import { emptyResume, normalizeResume } from "./model";

const KEY = "main";
const SAVED_KEY = `shortlist:live:${KEY}`;
const SESSION = { id: "a".repeat(43), mcp: `https://shortlist.example/mcp/s/${"a".repeat(43)}` };
let sockets;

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
  send(text) {
    this.sent.push(JSON.parse(text));
  }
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

// What a person types while the socket is down is newer than the session's copy,
// which is the copy the page last sent. Only a copy that differs from that is
// an edit made by someone else.
describe("a socket that reconnects after edits were typed", () => {
  const named = (name) => {
    const r = emptyResume();
    return normalizeResume({ ...r, info: { ...r.info, name } });
  };
  const withName = (resume) => resume.info.name;
  const live = (first) => {
    const edits = vi.fn();
    const view = renderHook(({ resume }) => useLiveSession({ key: KEY, resume, onAgentEdit: edits }), {
      initialProps: { resume: first },
    });
    act(() => sockets[0].open());
    act(() => sockets[0].receive({ type: "resume", by: "server", resume: first }));
    return { ...view, edits };
  };

  test("keeps them and sends them, instead of replacing them with the session's older copy", () => {
    const before = named("Jane LIVE-BEFORE");
    const typed = named("Jane TYPED-DURING-OUTAGE");
    const { rerender, edits } = live(named("Jane"));
    rerender({ resume: before });
    act(() => vi.advanceTimersByTime(SEND_DELAY));
    expect(sockets[0].sent).toEqual([{ type: "update", resume: before }]);
    // The server restarts: the socket drops, and the person types while it is away.
    act(() => sockets[0].drop());
    rerender({ resume: typed });
    act(() => vi.advanceTimersByTime(1000));
    expect(sockets).toHaveLength(2);
    act(() => sockets[1].open());
    act(() => sockets[1].receive({ type: "resume", by: "server", resume: before }));
    expect(edits).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(SEND_DELAY));
    expect(sockets[1].sent).toEqual([{ type: "update", resume: typed }]);
  });

  test("still shows an edit an agent made while the socket was down", () => {
    const before = named("Jane LIVE-BEFORE");
    const byAgent = named("Jane AGENT-DURING-OUTAGE");
    const { rerender, edits } = live(before);
    act(() => sockets[0].drop());
    rerender({ resume: named("Jane TYPED-DURING-OUTAGE") });
    act(() => vi.advanceTimersByTime(1000));
    act(() => sockets[1].open());
    act(() => sockets[1].receive({ type: "resume", by: "server", resume: byAgent }));
    expect(edits).toHaveBeenCalledTimes(1);
    expect(withName(edits.mock.calls[0][0])).toBe("Jane AGENT-DURING-OUTAGE");
  });

  test("on a page just loaded still shows what an agent changed while the tab was closed", () => {
    const edits = vi.fn();
    renderHook(() => useLiveSession({ key: KEY, resume: named("Jane"), onAgentEdit: edits }));
    act(() => sockets[0].open());
    act(() => sockets[0].receive({ type: "resume", by: "server", resume: named("Jane AGENT-WHILE-CLOSED") }));
    expect(edits).toHaveBeenCalledTimes(1);
    expect(withName(edits.mock.calls[0][0])).toBe("Jane AGENT-WHILE-CLOSED");
  });

  test("sends typing at once, then no faster than the pace", () => {
    const { rerender } = live(named("Jane"));
    rerender({ resume: named("Jane A") });
    act(() => vi.advanceTimersByTime(0));
    expect(sockets[0].sent).toHaveLength(1);
    rerender({ resume: named("Jane AB") });
    act(() => vi.advanceTimersByTime(SEND_DELAY - 1));
    expect(sockets[0].sent).toHaveLength(1);
    act(() => vi.advanceTimersByTime(1));
    expect(sockets[0].sent).toHaveLength(2);
  });

  test("an agent's edit keeps what was typed since the last send, and shows only the agent's change", () => {
    const withDesc = (name, userdesc) => {
      const r = named(name);
      return normalizeResume({ ...r, info: { ...r.info, userdesc } });
    };
    const { rerender, edits } = live(withDesc("Jane", "Summary"));
    rerender({ resume: withDesc("Jane", "Summary TYPED") });
    act(() => sockets[0].receive({ type: "resume", by: "agent", resume: withDesc("Jane R", "Summary") }));
    expect(edits).toHaveBeenCalledTimes(1);
    const merged = edits.mock.calls[0][0];
    expect(merged.info.name).toBe("Jane R");
    expect(merged.info.userdesc).toBe("Summary TYPED");
  });
});
