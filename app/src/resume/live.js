// "Connect your AI": a live session on the GleamCV server that serves this
// page (hosted/src/live.js). The page sends its resume to the session and gets
// a session code; an agent that is given it reads and edits the resume,
// and the page applies each agent edit as a change to keep or undo. The page can also
// tell the session what the person is asking about (ask), for the agent to read.
//
// Only the copy of the app that the server itself serves has the API: the
// GitHub Pages copy and this computer's copy answer 404 and show no button.
import { useCallback, useEffect, useRef, useState } from "react";
import { normalizeResume } from "./model";
import { merge3 } from "./merge";

const apiUrl = (path = "") => new URL(`api/live${path}`, document.baseURI);
const socketUrl = (id) => apiUrl(`/${id}`).href.replace(/^http/, "ws");
const sessionKey = (key) => `shortlist:live:${key}`;
// Typing is sent at once, then at most this often (a trailing send follows), as the whole resume. Sending at
// once keeps the window in which an agent could edit over it small; the pace stays under the server's limit.
export const SEND_DELAY = 800;
// A socket that closes before it opens (the server restarting or redeploying, a
// rate limit, a laptop just woken) is tried again after each of these waits, a
// minute in all. A browser never says why a socket failed to open.
export const RETRY_DELAYS = [1000, 2000, 4000, 8000, 15000, 30000];
// Stopping is tried at once, then after each of these waits.
const STOP_DELAYS = [0, 1000, 2000];

let probe = null;
// The answer is kept in this browser for a few hours, so opening the editor does not
// spend one of the server's daily requests each time. Only a clear answer is kept (the
// server says it can, or the address has no live sessions); a busy server or a network
// failure is asked again on the next load.
const PROBE_KEY = "shortlist:live-probe";
export const PROBE_HOURS = 6;
const readProbe = (now) => {
  try {
    const saved = JSON.parse(window.localStorage.getItem(PROBE_KEY));
    if (saved && typeof saved.at === "number" && now - saved.at < PROBE_HOURS * 3600_000 && now >= saved.at) return saved;
  } catch {
    // No storage, or not ours.
  }
  return null;
};
const writeProbe = (now, body) => {
  try {
    window.localStorage.setItem(PROBE_KEY, JSON.stringify({ at: now, body }));
  } catch {
    // Private mode: it is asked again next time.
  }
};
// Whether this copy of the app can start live sessions. Asked once a page load.
export function liveAvailable(fetcher = fetch, now = Date.now()) {
  if (probe) return probe;
  const saved = readProbe(now);
  if (saved) return (probe = Promise.resolve(saved.body));
  probe = fetcher(apiUrl(), { cache: "no-store" })
    .then(async (r) => {
      if (!r.ok) {
        if (r.status === 404) writeProbe(now, null);
        return null;
      }
      const body = await r.json();
      const answer = body?.live === true ? body : null;
      writeProbe(now, answer);
      return answer;
    })
    .catch(() => null);
  return probe;
}
export const resetLiveProbe = () => {
  probe = null;
};

export function useLiveAvailable() {
  const [info, setInfo] = useState(null);
  useEffect(() => {
    let on = true;
    liveAvailable().then((body) => on && setInfo(body));
    return () => {
      on = false;
    };
  }, []);
  return info;
}

const readSaved = (key) => {
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(sessionKey(key)));
    return saved && typeof saved.id === "string" && typeof saved.mcp === "string" ? saved : null;
  } catch {
    return null;
  }
};
const writeSaved = (key, value) => {
  try {
    if (value) window.sessionStorage.setItem(sessionKey(key), JSON.stringify(value));
    else window.sessionStorage.removeItem(sessionKey(key));
  } catch {
    // Private mode: the session still works until the page reloads.
  }
};

// The live session of the resume stored under `key`. onAgentEdit(resume) gets
// each edit an agent made, already normalized. The session survives a reload
// of the tab (its address is kept in sessionStorage).
// status: "off" | "starting" | "live" | "ended" | "unreachable" | "error" | "stopping" | "unstopped".
// Only the server ends a session (it sends "ended"). If it can't be reached for
// about a minute the status is "unreachable", and the address stays saved so a
// reload tries again.
// agent: when an agent last read or edited the resume (0: none has yet); did: "read" or "edit".
export function useLiveSession({ key, resume, onAgentEdit }) {
  const [state, setState] = useState(() => (readSaved(key) ? { status: "starting", ...readSaved(key) } : { status: "off" }));
  const socket = useRef(null);
  const retry = useRef(null);
  const lastSent = useRef(null); // the resume as the session last had it, as JSON
  const lastSentAt = useRef(0);
  const latest = useRef({ resume, onAgentEdit });
  latest.current = { resume, onAgentEdit };

  const connect = useCallback(
    // failed: how many sockets in a row closed without opening.
    (session, failed = 0) => {
      const ws = new WebSocket(socketUrl(session.id));
      socket.current = ws;
      let opened = false;
      let ended = false;
      ws.addEventListener("open", () => {
        opened = true;
        setState((s) => ({ agent: s.agent ?? 0, did: s.did, ...session, status: "live" }));
      });
      ws.addEventListener("message", (event) => {
        let message;
        try {
          message = JSON.parse(event.data);
        } catch {
          return;
        }
        if (message.type === "agent") setState((s) => ({ ...s, agent: Date.now(), did: message.did }));
        // A page that opens later is told when an agent first came.
        if (message.by === "server" && message.agent) setState((s) => ({ ...s, agent: s.agent || message.agent }));
        if (message.type === "resume" && message.resume && message.by !== "page") {
          const incoming = normalizeResume(message.resume);
          const json = JSON.stringify(incoming);
          // The session's copy is what this page last sent it (a reconnect after
          // a server restart): nothing changed there, and what was typed since
          // is newer and goes out as usual.
          if (json === lastSent.current) return;
          // Otherwise the first message is the session's copy: an agent may have
          // edited it while this tab was closed or on another resume.
          const current = latest.current.resume;
          if (json !== JSON.stringify(current)) {
            const base = lastSent.current ? JSON.parse(lastSent.current) : null;
            const typed = base && JSON.stringify(current) !== lastSent.current;
            lastSent.current = json;
            // Typing the session has not seen stays: only the agent's own changes are applied over it.
            latest.current.onAgentEdit(typed ? normalizeResume(merge3(base, incoming, current)) : incoming);
          } else lastSent.current = json;
        } else if (message.type === "ended") {
          ended = true;
          writeSaved(key, null);
          setState({ status: "ended", reason: message.reason });
        }
      });
      ws.addEventListener("close", () => {
        if (socket.current !== ws) return; // closed on purpose
        socket.current = null;
        if (ended) return;
        // An open socket that drops starts the count again.
        const tries = opened ? 0 : failed + 1;
        if (tries > RETRY_DELAYS.length) {
          setState({ status: "unreachable", ...session });
          return;
        }
        setState((s) => ({ agent: s.agent, did: s.did, ...session, status: "starting" }));
        retry.current = setTimeout(
          () => socket.current === null && readSaved(key)?.id === session.id && connect(session, tries),
          RETRY_DELAYS[Math.max(tries - 1, 0)]
        );
      });
    },
    [key]
  );

  // A session kept from before a reload: reconnect.
  useEffect(() => {
    const saved = readSaved(key);
    if (saved) connect(saved);
    return () => {
      clearTimeout(retry.current);
      const ws = socket.current;
      socket.current = null;
      ws?.close();
    };
  }, [key, connect]);

  // The page's own edits go to the session, batched.
  useEffect(() => {
    if (state.status !== "live") return;
    const json = JSON.stringify(resume);
    if (json === lastSent.current) return;
    // The first change goes out at once; later ones keep SEND_DELAY between sends.
    const wait = Math.max(0, lastSentAt.current + SEND_DELAY - Date.now());
    const timer = setTimeout(() => {
      const ws = socket.current;
      if (ws?.readyState !== 1) return;
      ws.send(JSON.stringify({ type: "update", resume }));
      lastSent.current = json;
      lastSentAt.current = Date.now();
    }, wait);
    return () => clearTimeout(timer);
  }, [resume, state.status]);

  const start = useCallback(async () => {
    setState({ status: "starting" });
    try {
      const response = await fetch(apiUrl(), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ resume: latest.current.resume }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        const busy = response.status === 429 || response.status >= 500;
        throw new Error(body.error || (busy ? "Live sessions are busy right now. Try again later; the editor itself still works." : `The server answered ${response.status}.`));
      }
      const session = { id: body.id, mcp: body.mcp, idleMinutes: body.idleMinutes, maxHours: body.maxHours };
      lastSent.current = JSON.stringify(latest.current.resume);
      writeSaved(key, session);
      connect(session);
    } catch (error) {
      setState({ status: "error", error: error.message || "The session couldn't start." });
    }
  }, [key, connect]);

  // What the person is asking about: { part, about, want } (ui/write/askAi.js). False when the session can't hear it.
  const ask = useCallback((request) => {
    const ws = socket.current;
    if (ws?.readyState !== 1) return false;
    ws.send(JSON.stringify({ type: "ask", ask: request }));
    return true;
  }, []);

  // Stopped only once the server says its copy is gone: until then the address would still answer.
  // Resolves to false when that could not be confirmed ("unstopped": the address stays saved, to try again).
  const end = useCallback(async () => {
    const { id } = state;
    clearTimeout(retry.current);
    const ws = socket.current;
    socket.current = null;
    ws?.close();
    setState((s) => ({ ...s, status: "stopping" }));
    let gone = !id;
    for (const wait of STOP_DELAYS) {
      if (gone) break;
      await new Promise((resolve) => setTimeout(resolve, wait));
      // keepalive: it still goes out if the page is closed meanwhile. 404: the server has no such session.
      gone = await fetch(apiUrl(`/${id}`), { method: "DELETE", keepalive: true }).then((r) => r.ok || r.status === 404, () => false);
    }
    if (gone) writeSaved(key, null);
    setState((s) => (gone ? { status: "off" } : { ...s, status: "unstopped" }));
    return gone;
  }, [key, state]);

  return { ...state, start, end, ask };
}
