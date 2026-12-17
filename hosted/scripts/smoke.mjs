// Checks a deployed copy of the hosted server from outside, the way a web chat
// uses it: node hosted/scripts/smoke.mjs https://gleamcv.pages.dev
// For the Worker's own old address, whose pages only forward to the home:
//   node hosted/scripts/smoke.mjs https://shortlist-resume-mcp.<subdomain>.workers.dev --old
// Exits non-zero on the first thing that doesn't work. Sends only the fictional example resume.
const base = (process.argv[2] || "").replace(/\/+$/, "");
if (!/^(https:\/\/|http:\/\/(localhost|127\.0\.0\.1)[:/])/.test(base + "/")) {
  console.error("Usage: node hosted/scripts/smoke.mjs https://<site address> [--old]");
  process.exit(2);
}
const old = process.argv.includes("--old");
// A failure names the address and the reason, not a bare stack trace, so the health issue can show it.
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  try {
    return await realFetch(url, init);
  } catch (error) {
    throw new Error(`Could not reach ${url}: ${error.cause?.code ?? error.cause?.message ?? error.message}`);
  }
};
process.on("uncaughtException", (error) => {
  console.error(`::error::${error.message}`);
  process.exit(1);
});
const HOME = "https://gleamcv.pages.dev";
const check = (cond, what) => {
  if (!cond) throw new Error(`Failed: ${what}`);
  console.log(`ok - ${what}`);
};
let id = 0;
const rpc = async (method, params) => {
  const res = await fetch(`${base}/mcp`, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: ++id, method, ...(params ? { params } : {}) }),
  });
  check(res.ok, `${method} answers HTTP ${res.status}`);
  const body = await res.json();
  if (body.error) throw new Error(`${method}: ${JSON.stringify(body.error)}`);
  return body.result;
};
const call = async (name, args) => {
  const r = await rpc("tools/call", { name, arguments: args });
  check(!r.isError, `${name} succeeds`);
  return JSON.parse(r.content[0].text);
};

const root = await fetch(`${base}/`);
const page = await root.text();
if (old) {
  check(root.ok && page.includes("Shortlist is now GleamCV") && page.includes('rel="canonical" href="https://gleamcv.pages.dev/"'), "GET / is the forwarding page to the new home");
  check((await fetch(`${base}/welcome/`)).ok, "GET /welcome/ is a forwarding page");
  const gone = await fetch(`${base}/no-such-page-here`);
  check(gone.status === 404, "an unknown address answers 404");
} else {
  check(root.ok && /<title>[^<]*GleamCV/i.test(page) && page.includes('id="root"'), "GET / serves the GleamCV editor");
  check((await fetch(`${base}/welcome/`)).ok, "GET /welcome/ serves the landing page");
  const gone = await fetch(`${base}/no-such-page-here`);
  check(gone.status === 404 && !(await gone.text()).includes('id="root"'), "an unknown address answers 404, not the editor's page");
  const headers = (await fetch(`${base}/`)).headers;
  check(/script-src 'self'/.test(headers.get("content-security-policy") || ""), "the site's security headers are on");
  check(headers.get("access-control-allow-origin") === null, "static files send no Access-Control-Allow-Origin");
}
const info = await fetch(`${base}/mcp`);
check(info.ok && (await info.text()).includes(`${base}/mcp`), "GET /mcp in a browser describes the server");
check((await fetch(`${base}/mcp`, { headers: { accept: "text/event-stream" } })).status === 405, "an event-stream GET /mcp is refused (POST only)");
const init = await rpc("initialize", {
  protocolVersion: "2025-06-18",
  capabilities: {},
  clientInfo: { name: "gleamcv-smoke", version: "1" },
});
check(init.serverInfo?.name === "gleamcv", `initialize names the server (version ${init.serverInfo?.version})`);
const { tools } = await rpc("tools/list");
check(tools.some((t) => t.name === "share_link") && tools.some((t) => t.name === "validate_resume"), `tools/list has ${tools.length} tools`);
const example = await call("example_resume", { mode: "professional" });
const valid = await call("validate_resume", { resume: example });
check(valid.ok === true, "the example resume validates");
const share = await call("share_link", { resume: example });
check(share.url?.startsWith(`${old ? HOME : base}/#r=`), "share_link returns a link to the editor on the home address");
const { prompts } = await rpc("prompts/list");
check(prompts.length >= 4, `prompts/list has ${prompts.length} prompts`);
console.log("The hosted server works end to end.");
