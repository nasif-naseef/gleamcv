// "Connect your AI": a live session on the Shortlist server that serves this
// page (hosted/src/live.js). The page sends its resume to the session and gets
// a personal MCP address; an agent connected there reads and edits the resume,
// and the page applies each agent edit as a change to keep or undo.
//
// Only the copy of the app that the server itself serves has the API: the
// GitHub Pages copy and this computer's copy answer 404 and show no button.
import { useCallback, useEffect, useRef, useState } from "react";
import { normalizeResume } from "./model";

const apiUrl = (path = "") => new URL(`api/live${path}`, document.baseURI);
const socketUrl = (id) => apiUrl(`/${id}`).href.replace(/^http/, "ws");
const sessionKey = (key) => `shortlist:live:${key}`;
// Typing is sent at most this often, as the whole resume.
export const SEND_DELAY = 800;

let probe = null;
// Whether this copy of the app can start live sessions. Asked once a page load.
export function liveAvailable(fetcher = fetch) {
  probe ??= fetcher(apiUrl(), { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : null))
    .then((body) => (body?.live === true ? body : null))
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
// status: "off" | "starting" | "live" | "ended" | "error".
export function useLiveSession({ key, resume, onAgentEdit }) {
  const [state, setState] = useState(() => (readSaved(key) ? { status: "starting", ...readSaved(key) } : { status: "off" }));
  const socket = useRef(null);
  const lastSent = useRef(null); // the resume as the session last had it, as JSON
  const latest = useRef({ resume, onAgentEdit });
  latest.current = { resume, onAgentEdit };

  const connect = useCallback(
    (session) => {
      const ws = new WebSocket(socketUrl(session.id));
      socket.current = ws;
      let opened = false;
      let ended = false;
      ws.addEventListener("open", () => {
        opened = true;
        setState({ status: "live", ...session });
      });
      ws.addEventListener("message", (event) => {
        let message;
        try {
          message = JSON.parse(event.data);
        } catch {
          return;
        }
        if (message.type === "resume" && message.resume && message.by !== "page") {
          const incoming = normalizeResume(message.resume);
          const json = JSON.stringify(incoming);
          // The first message is the session's copy: an agent may have edited it
          // while this tab was closed or on another resume.
          if (json !== JSON.stringify(latest.current.resume)) {
            lastSent.current = json;
            latest.current.onAgentEdit(incoming);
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
        // Never opened: the session is gone (ended or expired).
        if (!opened) {
          writeSaved(key, null);
          setState({ status: "ended", reason: "expired" });
          return;
        }
        // Dropped: try again shortly.
        setState({ status: "starting", ...session });
        setTimeout(() => socket.current === null && readSaved(key)?.id === session.id && connect(session), 2000);
      });
    },
    [key]
  );

  // A session kept from before a reload: reconnect.
  useEffect(() => {
    const saved = readSaved(key);
    if (saved) connect(saved);
    return () => {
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
    const timer = setTimeout(() => {
      const ws = socket.current;
      if (ws?.readyState !== 1) return;
      ws.send(JSON.stringify({ type: "update", resume }));
      lastSent.current = json;
    }, SEND_DELAY);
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
      if (!response.ok) throw new Error(body.error || `The server answered ${response.status}.`);
      const session = { id: body.id, mcp: body.mcp, idleMinutes: body.idleMinutes, maxHours: body.maxHours };
      lastSent.current = JSON.stringify(latest.current.resume);
      writeSaved(key, session);
      connect(session);
    } catch (error) {
      setState({ status: "error", error: error.message || "The session couldn't start." });
    }
  }, [key, connect]);

  const end = useCallback(async () => {
    const id = state.id;
    writeSaved(key, null);
    const ws = socket.current;
    socket.current = null;
    ws?.close();
    setState({ status: "off" });
    if (id) await fetch(apiUrl(`/${id}`), { method: "DELETE" }).catch(() => {});
  }, [key, state.id]);

  return { ...state, start, end };
}
