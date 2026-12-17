// Live sessions: "Connect your AI" in the editor. The open page starts a
// session with its resume and gets a personal MCP address,
// <origin>/mcp/s/<id>. An agent connected to that address reads and edits the
// resume, and the page shows each edit for the person to keep or undo.
//
// The resume lives in one Durable Object per session (SQLite-backed, free
// plan), only while the session lasts: it ends when the person presses Stop,
// 30 minutes after the last page closes, or 12 hours after it started,
// whichever comes first, and then everything it held is deleted. Only the page
// keeps a session alive: an agent reading or writing does not. A session that
// no page ever opened ends after two minutes.
//
// The id is 32 random bytes (256 bits): the address is the only key, so
// anyone who has it can read and edit the resume until the session ends.

export const IDLE_MS = 30 * 60 * 1000;
export const MAX_AGE_MS = 12 * 60 * 60 * 1000;
const CHECK_MS = 5 * 60 * 1000;
// A session whose page never connected (it was abandoned) ends after this.
export const ABANDON_MS = 2 * 60 * 1000;
// A resume with a photo is well under this.
export const MAX_RESUME = 1_000_000;
// Agent calls a session takes in a minute, and saves from the page.
export const AGENT_PER_MINUTE = 60;
const PAGE_PER_MINUTE = 240;

const ID = /^[A-Za-z0-9_-]{43}$/;
export const isSessionId = (id) => typeof id === "string" && ID.test(id);

export function newSessionId() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

const json = (body, status = 200) => Response.json(body, { status });

// Counts calls in the current minute; true while under the limit.
function makeLimiter(perMinute) {
  let minute = 0;
  let count = 0;
  return (now) => {
    const m = Math.floor(now / 60_000);
    if (m !== minute) {
      minute = m;
      count = 0;
    }
    count += 1;
    return count <= perMinute;
  };
}

// The Durable Object. A plain class (no base class) so it loads outside
// workerd too; Cloudflare calls fetch, webSocketMessage, webSocketClose and
// alarm. Storage keys: "session" = { resume, version, created, active }.
export class LiveSession {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.agentLimit = makeLimiter(AGENT_PER_MINUTE);
    this.pageLimit = makeLimiter(PAGE_PER_MINUTE);
  }

  now() {
    return Date.now();
  }

  async load() {
    const session = await this.ctx.storage.get("session");
    if (!session) return null;
    const now = this.now();
    const sockets = this.ctx.getWebSockets().length;
    if (
      now - session.created > MAX_AGE_MS ||
      (now - session.active > IDLE_MS && !sockets) ||
      (!session.connected && !sockets && now - session.created > ABANDON_MS)
    ) {
      await this.end("expired");
      return null;
    }
    return session;
  }

  // Writes the session. The idle clock moves only when the page did something
  // (page = true): an agent that keeps reading must not keep a session alive.
  async save(session, page = false) {
    if (page) session.active = this.now();
    await this.ctx.storage.put("session", session);
  }

  async end(reason) {
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.send(JSON.stringify({ type: "ended", reason }));
        ws.close(1000, reason);
      } catch {
        // Already gone.
      }
    }
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
  }

  broadcast(message, except) {
    const text = JSON.stringify(message);
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === except) continue;
      try {
        ws.send(text);
      } catch {
        // Closed while sending.
      }
    }
  }

  async fetch(request) {
    const url = new URL(request.url);
    const now = this.now();

    if (url.pathname === "/start" && request.method === "POST") {
      if (await this.ctx.storage.get("session")) return json({ error: "This session already exists." }, 409);
      const { resume } = await request.json();
      await this.ctx.storage.put("session", { resume, version: 1, created: now, active: now });
      await this.ctx.storage.setAlarm(now + ABANDON_MS);
      return json({ ok: true, version: 1 });
    }

    const session = await this.load();
    if (!session) {
      // A page's socket for a session this server doesn't have (it ended, it
      // expired, or it never was): accept it, say so and close. A browser never
      // sees the status of a refused upgrade, so a 404 here would look the same
      // to the page as a server that is down, so only this message ends a
      // session there. A page loaded before this treats it as any "ended".
      if (request.headers.get("upgrade") === "websocket") {
        const [client, server] = Object.values(new WebSocketPair());
        server.accept();
        server.send(JSON.stringify({ type: "ended" }));
        server.close(1000, "ended");
        return new Response(null, { status: 101, webSocket: client });
      }
      return json({ error: "This live session has ended. Ask the person to press Connect your AI again for a new address." }, 404);
    }

    if (request.headers.get("upgrade") === "websocket") {
      const [client, server] = Object.values(new WebSocketPair());
      this.ctx.acceptWebSocket(server);
      server.send(JSON.stringify({ type: "resume", by: "server", version: session.version, resume: session.resume, ends: session.created + MAX_AGE_MS }));
      const first = !session.connected;
      session.connected = true;
      await this.save(session, true);
      if (first) await this.ctx.storage.setAlarm(now + CHECK_MS);
      return new Response(null, { status: 101, webSocket: client });
    }

    if (url.pathname === "/end" && request.method === "POST") {
      await this.end("ended");
      return json({ ok: true });
    }

    // The agent's side, from the MCP tools.
    if (!this.agentLimit(now)) return json({ error: "Too many calls on this live session; wait a minute." }, 429);
    if (url.pathname === "/resume" && request.method === "GET") {
      return json({ version: session.version, resume: session.resume });
    }
    if (url.pathname === "/resume" && request.method === "PUT") {
      const { resume, version } = await request.json();
      if (version !== session.version) {
        return json({ error: `The resume changed since version ${version} (it is at version ${session.version}); the person may be typing. Call get_resume again and redo the edit on what it returns.` }, 409);
      }
      session.resume = resume;
      session.version += 1;
      await this.save(session);
      this.broadcast({ type: "resume", by: "agent", version: session.version, resume });
      return json({ ok: true, version: session.version, pages: this.ctx.getWebSockets().length });
    }
    return json({ error: "Not found." }, 404);
  }

  // The page's side: its own edits, as the whole resume.
  async webSocketMessage(ws, data) {
    let message;
    try {
      message = JSON.parse(typeof data === "string" ? data : new TextDecoder().decode(data));
    } catch {
      return;
    }
    const session = await this.load();
    if (!session) return;
    if (message?.type !== "update" || !message.resume || typeof message.resume !== "object") return;
    if (!this.pageLimit(this.now())) return ws.send(JSON.stringify({ type: "slow-down" }));
    if (JSON.stringify(message.resume).length > MAX_RESUME) return ws.send(JSON.stringify({ type: "too-large" }));
    session.resume = message.resume;
    session.version += 1;
    await this.save(session, true);
    ws.send(JSON.stringify({ type: "saved", version: session.version }));
    this.broadcast({ type: "resume", by: "page", version: session.version, resume: session.resume }, ws);
  }

  async webSocketClose(ws, code) {
    try {
      ws.close(code === 1005 || code === 1006 ? 1000 : code, "closing");
    } catch {
      // Already closed.
    }
    const session = await this.ctx.storage.get("session");
    if (session) await this.save(session, true); // the idle time counts from the last page closing
  }

  async alarm() {
    const session = await this.load();
    if (!session) return;
    // An open page keeps the session alive (up to MAX_AGE_MS).
    if (this.ctx.getWebSockets().length) await this.save(session, true);
    await this.ctx.storage.setAlarm(this.now() + (session.connected ? CHECK_MS : ABANDON_MS));
  }
}

// Starts one address may make in a UTC day. A person starts a few; a script that starts and abandons
// sessions would spend the account's free daily allowance for everyone. The count lives in one small
// Durable Object per address and day (see DayCount); the address itself is never stored.
export const DAILY_STARTS = 40;

// The name of the day counter for an address: a hash of the address and the UTC date, so the
// object's name holds no address and a new day starts a new, empty counter.
export async function dayCounterName(ip, now = Date.now()) {
  const day = new Date(now).toISOString().slice(0, 10);
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`starts|${day}|${ip}`)));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

// Counts starts for one address on one day. POST adds one and answers { ok, count }; ok is false
// from the DAILY_STARTS + 1st start on. The object deletes itself at the end of the UTC day.
export class DayCount {
  constructor(ctx) {
    this.ctx = ctx;
    this.now = () => Date.now();
  }

  async fetch() {
    const count = ((await this.ctx.storage.get("n")) ?? 0) + 1;
    await this.ctx.storage.put("n", count);
    if (count === 1) await this.ctx.storage.setAlarm(Math.ceil((this.now() + 1) / 86_400_000) * 86_400_000);
    return json({ ok: count <= DAILY_STARTS, count });
  }

  async alarm() {
    await this.ctx.storage.deleteAll();
  }
}
