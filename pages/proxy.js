// The part of the website that runs code: /mcp, /mcp/*, /api/* and
// /.well-known/* (build/_routes.json), handed to the Worker through the
// service binding MCP (pages/wrangler.jsonc).
//
// The request goes on as it came: the same address (so the Worker's own checks
// see https://gleamcv.pages.dev as the origin, and the MCP address it hands out
// for a live session uses this host), the same body, and the same headers,
// WebSocket upgrades included. The one addition is x-gleamcv-client-ip, a copy
// of the caller's address that the Worker's rate limit reads only if
// cf-connecting-ip did not arrive (hosted/src/guard.js).
//
// Nothing is logged or stored here. If the Worker cannot be reached the answer
// says so in words and a 503, never a stack trace.
export async function proxy(context) {
  const { request, env } = context;
  if (!env.MCP) return new Response("The GleamCV server is not connected to this site.\n", { status: 503, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
  const forwarded = new Request(request);
  forwarded.headers.delete("x-gleamcv-client-ip"); // never trust one a caller sent
  const ip = request.headers.get("cf-connecting-ip");
  if (ip) forwarded.headers.set("x-gleamcv-client-ip", ip);
  try {
    return await env.MCP.fetch(forwarded);
  } catch {
    return new Response("The GleamCV server did not answer. Try again in a minute.\n", { status: 503, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", "retry-after": "60" } });
  }
}
