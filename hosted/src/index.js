// The Worker: the Shortlist website (static assets from ../build, served by
// Cloudflare before this code runs) and a stateless MCP endpoint at /mcp
// (Streamable HTTP, JSON responses, no session). A browser that opens /mcp gets
// a short text page about the server. A fresh server and transport serve each
// request, nothing is kept between requests, and nothing from a request is
// logged or stored.
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { MAX_BODY, VERSION, createServer } from "./server.js";
import { originAllowed, overLimit } from "./guard.js";

// Only the default export: workerd refuses other named exports from the main module.

const text = (body, status = 200, headers = {}) =>
  new Response(body, { status, headers: { "content-type": "text/plain; charset=utf-8", ...headers } });

function infoPage(origin) {
  return `Shortlist MCP server ${VERSION}

This is a remote Model Context Protocol (MCP) server for Shortlist, a free,
local-first resume builder: ${origin}/

Endpoint: ${origin}/mcp  (Streamable HTTP, no sign-in)

Add that address as a custom connector in claude.ai (Settings > Connectors) or
in ChatGPT (developer mode). The chat can then read the resume format, check a
resume, match it to a job ad, deal style ideas, export plain text, and make a
link that opens the resume on the Shortlist website (${origin}/) to edit and print.

Privacy: this server stores nothing. Each request is handled and forgotten:
no database, no accounts, no logs of what you send. A share link carries the
resume in its # part; anyone with the link can read it.

Source and setup: https://github.com/nasif-naseef/shortlist-resume/tree/main/hosted
`;
}

// A GET that isn't asking for an event stream is a person opening the address.
const wantsPage = (request) =>
  (request.method === "GET" || request.method === "HEAD") && !(request.headers.get("accept") || "").includes("text/event-stream");

const rpcError = (status, message, headers = {}) =>
  Response.json({ jsonrpc: "2.0", error: { code: -32000, message }, id: null }, { status, headers });

async function handleMcp(request, env, origin) {
  if (wantsPage(request)) return text(infoPage(origin));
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
  // Share links open on this same address, where the editor is.
  const server = createServer({ site: `${origin}/` });
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  return transport.handleRequest(request, { parsedBody });
}

export default {
  async fetch(request, env = {}) {
    const url = new URL(request.url);
    if (url.pathname === "/mcp") return handleMcp(request, env, url.origin);
    // Everything else is the website. Cloudflare serves the files that exist
    // before this code runs (wrangler.jsonc, run_worker_first); this is for
    // paths that reach the Worker anyway, and for tests without the assets.
    if (env.ASSETS) return env.ASSETS.fetch(request);
    if (url.pathname === "/" && (request.method === "GET" || request.method === "HEAD")) return text(infoPage(url.origin));
    return text("Not found. The MCP endpoint is /mcp.\n", 404);
  },
};
