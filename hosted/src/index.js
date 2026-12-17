// The Worker: the GleamCV website (static assets from ../build, served by
// Cloudflare before this code runs) and a stateless MCP endpoint at /mcp
// (Streamable HTTP, JSON responses, no session). A browser that opens /mcp gets
// a short text page about the server. A fresh server and transport serve each
// request, nothing is kept between requests, and nothing from a request is
// logged or stored.
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { MAX_BODY, VERSION, createServer } from "./server.js";
import { DayCount, IDLE_MS, LiveSession, MAX_AGE_MS, MAX_RESUME, dayCounterName, isSessionId, newSessionId } from "./live.js";
import { clientKey, originAllowed, overLimit } from "./guard.js";

// The main module exports the handler and the Durable Object classes (the live
// sessions, and the daily count of starts), nothing else: workerd refuses other
// named exports from it.
export { DayCount, LiveSession };

// Headers on every answer this code makes (the site's own files get theirs from
// app/public/_headers, which Cloudflare applies to static files only).
const HARDEN = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
  "content-security-policy": "default-src 'none'; frame-ancestors 'none'",
  "cache-control": "no-store",
};
function hardened(response) {
  if (response.status === 101 || response.webSocket) return response;
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(HARDEN)) if (!headers.has(name)) headers.set(name, value);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

const text = (body, status = 200, headers = {}) =>
  new Response(body, { status, headers: { "content-type": "text/plain; charset=utf-8", ...headers } });

function infoPage(origin) {
  return `GleamCV MCP server ${VERSION}

This is a remote Model Context Protocol (MCP) server for GleamCV, a free,
local-first resume builder: ${origin}/

Endpoint: ${origin}/mcp  (Streamable HTTP, no sign-in)

Add that address as a custom connector in claude.ai (Settings > Connectors) or
in ChatGPT (developer mode). The chat can then read the resume format, check a
resume, match it to a job ad, deal style ideas, export plain text, and make a
link that opens the resume on the GleamCV website (${origin}/) to edit and print.

Privacy: this /mcp address stores nothing. Each request is handled and forgotten:
no database, no accounts, no logs of what you send. A share link carries the
resume in its # part; anyone with the link can read it. The one exception is a
live session started from the editor, which keeps one resume on this server until
you end it, 30 minutes after its page closes, or 12 hours, whichever is first.

Source and setup: https://github.com/nasif-naseef/gleamcv/tree/main/hosted
`;
}

// A GET that isn't asking for an event stream is a person opening the address.
const wantsPage = (request) =>
  (request.method === "GET" || request.method === "HEAD") && !(request.headers.get("accept") || "").includes("text/event-stream");

function livePage(origin) {
  return `GleamCV live session

This is a personal MCP address that an editor page on ${origin}/ handed out
with "Connect your AI". An AI agent connected to it can read and change the
resume open on that page; the page shows each change to keep or undo.

Add it as a custom connector (no sign-in) in claude.ai or ChatGPT, or in
Claude Code: claude mcp add --transport http gleamcv <this address>

The resume is kept on the server only while the session lasts: until Stop is pressed,
30 minutes after the page closes, or 12 hours at most. Anyone with this address
can read and edit the resume until then.
`;
}

const rpcError = (status, message, headers = {}) =>
  Response.json({ jsonrpc: "2.0", error: { code: -32000, message }, id: null }, { status, headers });

async function handleMcp(request, env, origin, live = null) {
  if (wantsPage(request)) return text(live ? livePage(origin) : infoPage(origin));
  if (!originAllowed(request.headers.get("origin"), origin, env?.ALLOWED_ORIGINS)) {
    return rpcError(403, "Origin not allowed: this server takes requests from chat apps' servers, not from other websites.");
  }
  if (await overLimit(env, request)) {
    return rpcError(429, "Too many requests from this address. Wait a minute and try again.", { "Retry-After": "60" });
  }
  // Stateless: no standalone SSE stream (GET) and no session to end (DELETE).
  if (request.method !== "POST") {
    return Response.json(
      { jsonrpc: "2.0", error: { code: -32000, message: "Method not allowed: this stateless server takes POST only." }, id: null },
      { status: 405, headers: { Allow: "POST" } }
    );
  }
  const body = await request.text();
  if (body.length > MAX_BODY) {
    return Response.json({ jsonrpc: "2.0", error: { code: -32600, message: "Request too large." }, id: null }, { status: 413 });
  }
  let parsedBody;
  try {
    parsedBody = JSON.parse(body);
  } catch {
    return Response.json({ jsonrpc: "2.0", error: { code: -32700, message: "Parse error: the body is not JSON." }, id: null }, { status: 400 });
  }
  // Share links open on the website's home (SITE_ORIGIN), which is also where
  // the editor is when the call came through it; a connector set up on the old
  // Worker address still hands out links to the home.
  const open = env?.LIVE ? (code) => liveResume(env, code) : null;
  const server = createServer({ site: `${env?.SITE_ORIGIN || origin}/`, live, open });
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  return transport.handleRequest(request, { parsedBody });
}

// ---- live sessions (live.js) ----

const SESSION_PATH = /^\/mcp\/s\/([^/]+)$/;
const API_PATH = /^\/api\/live(?:\/([^/]+))?$/;

const stubFor = (env, id) => env.LIVE.get(env.LIVE.idFromName(id));

// When Cloudflare refuses a call (a limit of the free plan, an outage) the stub throws;
// say so in plain words instead of passing the raw error on.
const BUSY = "Live sessions are busy right now (the server's daily allowance may be used up, it resets at 00:00 UTC). Try again in a few minutes.";
async function asked(call) {
  try {
    return await call();
  } catch {
    throw new Error(BUSY);
  }
}

// The session's resume, for the MCP tools.
function liveResume(env, id) {
  const stub = stubFor(env, id);
  const answer = async (response) => {
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || `The live session answered ${response.status}.`);
    return body;
  };
  return {
    read: async () => answer(await asked(() => stub.fetch("https://live/resume"))),
    write: async (resume, version) =>
      answer(await asked(() => stub.fetch("https://live/resume", { method: "PUT", body: JSON.stringify({ resume, version }) }))),
  };
}

// Only the editor page on this address may start, watch or end a session:
// its requests carry this address as their Origin.
const sameOrigin = (request, origin) => request.headers.get("origin") === origin;
const apiError = (message, status) => Response.json({ error: message }, { status });

async function handleApi(request, env, url, id) {
  try {
    return await handleApiCall(request, env, url, id);
  } catch {
    return apiError(BUSY, 503);
  }
}

async function handleApiCall(request, env, url, id) {
  if (!env.LIVE) return apiError("Live sessions aren't available here.", 404);
  // The same per-address limit as /mcp (guard.js), on every live-session call.
  if (await overLimit(env, request)) return apiError("Too many requests from this address. Wait a minute and try again.", 429);
  if (!id && (request.method === "GET" || request.method === "HEAD")) {
    return Response.json({ live: true, idleMinutes: IDLE_MS / 60000, maxHours: MAX_AGE_MS / 3600000 }, { headers: { "cache-control": "no-store" } });
  }
  if (!sameOrigin(request, url.origin)) return apiError("Only the GleamCV editor on this address can do that.", 403);

  if (!id && request.method === "POST") {
    const ip = clientKey(request);
    if (env.LIVE_STARTS && !(await env.LIVE_STARTS.limit({ key: ip })).success) {
      return apiError("Too many live sessions started from here; wait a minute.", 429);
    }
    if (env.LIVE_DAY) {
      const counter = env.LIVE_DAY.get(env.LIVE_DAY.idFromName(await dayCounterName(ip)));
      const counted = await (await counter.fetch("https://day/start", { method: "POST" })).json();
      if (!counted.ok) return apiError("This address has started as many live sessions as it can today. Try again tomorrow.", 429);
    }
    const body = await request.text();
    if (body.length > MAX_RESUME) return apiError("The resume is too large for a live session (is the photo very large?).", 413);
    let resume;
    try {
      ({ resume } = JSON.parse(body));
    } catch {
      return apiError("The body is not JSON.", 400);
    }
    if (!resume || typeof resume !== "object" || Array.isArray(resume)) return apiError("Send { resume }.", 400);
    const session = newSessionId();
    const started = await stubFor(env, session).fetch("https://live/start", { method: "POST", body: JSON.stringify({ resume }) });
    if (!started.ok) return apiError("Couldn't start the session.", 500);
    return Response.json(
      { id: session, mcp: `${url.origin}/mcp/s/${session}`, idleMinutes: IDLE_MS / 60000, maxHours: MAX_AGE_MS / 3600000 },
      { headers: { "cache-control": "no-store" } }
    );
  }
  if (!isSessionId(id)) return apiError("No such session.", 404);
  if (request.method === "GET" && request.headers.get("upgrade") === "websocket") return stubFor(env, id).fetch(request);
  if (request.method === "DELETE") return stubFor(env, id).fetch("https://live/end", { method: "POST" });
  return apiError("Not found.", 404);
}

const NOT_FOUND = "Not found. The GleamCV editor is at /, the MCP endpoint at /mcp.\n";

// Answers from this code get the headers above. The site's own files keep the ones
// from app/public/_headers, so they go through untouched.
async function route(request, env, url) {
  // /mcp/ is /mcp.
  const path = url.pathname.length > 1 && url.pathname.endsWith("/") ? url.pathname.slice(0, -1) : url.pathname;
  if (path === "/mcp") return hardened(await handleMcp(request, env, url.origin));
  const session = path.match(SESSION_PATH);
  if (session) {
    if (!env.LIVE || !isSessionId(session[1])) return hardened(text("No such live session. The MCP endpoint is /mcp.\n", 404));
    return hardened(await handleMcp(request, env, url.origin, liveResume(env, session[1])));
  }
  const api = url.pathname.match(API_PATH);
  if (api) return hardened(await handleApi(request, env, url, api[1]));
  // ChatGPT's domain check reads a token here; any other /.well-known path is not ours.
  if (url.pathname === "/.well-known/openai-apps-challenge" && env.OPENAI_APPS_CHALLENGE) {
    return hardened(text(`${env.OPENAI_APPS_CHALLENGE}\n`));
  }
  if (url.pathname.startsWith("/.well-known/")) return hardened(text(NOT_FOUND, 404));
  // Everything else is the website. Cloudflare serves the files that exist
  // before this code runs (wrangler.jsonc, run_worker_first); this is for
  // paths that reach the Worker anyway, and for tests without the assets.
  if (env.ASSETS) return env.ASSETS.fetch(request);
  if (url.pathname === "/" && (request.method === "GET" || request.method === "HEAD")) return hardened(text(infoPage(url.origin)));
  return hardened(text(NOT_FOUND, 404));
}

export default {
  async fetch(request, env = {}) {
    return route(request, env, new URL(request.url));
  },
};
