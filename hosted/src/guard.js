// Who may call /mcp, and how often. The server stores nothing and has no
// sign-in, so this guards the shared daily request allowance and keeps other
// websites' pages from posting to it from a visitor's browser.

// Chat apps call the server from their own servers and send no Origin header.
// A browser always sends one; these are the browser origins let through.
const BROWSER_ORIGINS = new Set(["https://claude.ai", "https://chatgpt.com", "https://chat.openai.com"]);

const isLocal = (origin) => {
  try {
    const { protocol, hostname } = new URL(origin);
    return (protocol === "http:" || protocol === "https:") && (hostname === "localhost" || hostname === "127.0.0.1");
  } catch {
    return false;
  }
};

// extra: a comma-separated list from the ALLOWED_ORIGINS variable, if set.
export function originAllowed(origin, self, extra = "") {
  if (origin === null || origin === undefined || origin === "") return true;
  if (origin === self || BROWSER_ORIGINS.has(origin) || isLocal(origin)) return true;
  return String(extra)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .includes(origin);
}

// The caller's address, for the count only. Cloudflare sets cf-connecting-ip on
// every request that reaches the Worker. A request that comes through the
// website's Pages function (pages/functions) carries the same header; if a
// platform change ever dropped it, the function also sends x-gleamcv-client-ip,
// which is read only when cf-connecting-ip is missing. Anything else counts as
// one shared "unknown" caller.
export const clientKey = (request) => request.headers.get("cf-connecting-ip") || request.headers.get("x-gleamcv-client-ip") || "unknown";

// True when this visitor has made too many calls lately. Uses the MCP_LIMITER
// rate-limit binding (wrangler.jsonc), keyed by the caller's IP address, which
// is used only for the count and never stored. Without the binding, or if the
// limiter itself fails, requests go through.
export async function overLimit(env, request) {
  const limiter = env && env.MCP_LIMITER;
  if (!limiter) return false;
  const key = clientKey(request);
  try {
    const { success } = await limiter.limit({ key });
    return !success;
  } catch {
    return false;
  }
}
