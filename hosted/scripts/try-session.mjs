// Tries a live session ("Connect your AI") from outside, as the editor page and
// an AI agent would: node hosted/scripts/try-session.mjs <worker address>
// Starts a session with the fictional example resume, opens the page's socket,
// connects to the personal address with the MCP SDK's client, edits the resume
// as an agent and checks the page hears it, then ends the session and checks
// the address stops working. Exits non-zero on the first thing that fails.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { readFileSync } from "node:fs";

const base = (process.argv[2] || "").replace(/\/+$/, "");
if (!/^(https:\/\/|http:\/\/(localhost|127\.0\.0\.1)[:/])/.test(base + "/")) {
  console.error("Usage: node hosted/scripts/try-session.mjs https://<worker address>");
  process.exit(2);
}
const check = (cond, what) => {
  if (!cond) throw new Error(`Failed: ${what}`);
  console.log(`ok - ${what}`);
};
const example = JSON.parse(readFileSync(new URL("../../engine/examples/professional.json", import.meta.url), "utf8")).resume;
const origin = new URL(base).origin;

check((await (await fetch(`${base}/api/live`)).json()).live === true, "the editor can tell live sessions work here");
const refused = await fetch(`${base}/api/live`, { method: "POST", headers: { origin: "https://example.com" }, body: JSON.stringify({ resume: example }) });
check(refused.status === 403, "another site can't start a session");

const started = await fetch(`${base}/api/live`, { method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify({ resume: example }) });
check(started.ok, `the editor starts a session (HTTP ${started.status})`);
const session = await started.json();
check(/^[A-Za-z0-9_-]{43}$/.test(session.id) && session.mcp === `${base}/mcp/s/${session.id}`, "the session has a 256-bit id and a personal MCP address");

// The page's socket.
const heard = [];
const ws = new WebSocket(`${base.replace(/^http/, "ws")}/api/live/${session.id}`, { headers: { origin } });
await new Promise((resolve, reject) => {
  ws.addEventListener("message", (event) => {
    heard.push(JSON.parse(event.data));
    resolve();
  });
  ws.addEventListener("error", () => reject(new Error("the page's socket failed")));
});
check(heard[0]?.type === "resume" && heard[0].resume.info.name === example.info.name, "the page's socket gets the resume");
const waitFor = async (test, what) => {
  for (let i = 0; i < 50 && !heard.some(test); i++) await new Promise((r) => setTimeout(r, 100));
  check(heard.some(test), what);
};

// The page types something.
ws.send(JSON.stringify({ type: "update", resume: { ...example, info: { ...example.info, subtitle: "Typed on the page" } } }));
await waitFor((m) => m.type === "saved", "the page's own edit is saved");

// The agent.
const client = new Client({ name: "shortlist-try-session", version: "1" });
await client.connect(new StreamableHTTPClientTransport(new URL(session.mcp)));
const { tools } = await client.listTools();
check(["get_resume", "update_resume", "validate_resume", "share_link"].every((n) => tools.some((t) => t.name === n)), `the agent sees ${tools.length} tools, get_resume and update_resume among them`);
const read = async () => JSON.parse((await client.callTool({ name: "get_resume", arguments: {} })).content[0].text);
const open = await read();
check(open.resume.info.subtitle === "Typed on the page", "get_resume returns what the page typed");
const valid = JSON.parse((await client.callTool({ name: "validate_resume", arguments: {} })).content[0].text);
check(valid.ok === true, "validate_resume works on the open resume with no resume argument");

const edited = { ...open.resume, info: { ...open.resume.info, subtitle: "Edited by the agent" } };
const stale = await client.callTool({ name: "update_resume", arguments: { resume: edited, version: open.version - 1 } });
check(stale.isError && /changed since/.test(stale.content[0].text), "an edit on an old version is refused");
const saved = JSON.parse((await client.callTool({ name: "update_resume", arguments: { resume: edited, version: open.version } })).content[0].text);
check(saved.ok && saved.pageOpen === true, "update_resume saves while the page is open");
await waitFor((m) => m.type === "resume" && m.by === "agent" && m.resume.info.subtitle === "Edited by the agent", "the open page hears the agent's edit");

const share = JSON.parse((await client.callTool({ name: "share_link", arguments: {} })).content[0].text);
check(share.url.startsWith(`${base}/#r=`), "share_link on the open resume links to this address");

// End.
const ended = await fetch(`${base}/api/live/${session.id}`, { method: "DELETE", headers: { origin } });
check(ended.ok, "the editor ends the session");
await waitFor((m) => m.type === "ended", "the page hears that it ended");
const after = await client.callTool({ name: "get_resume", arguments: {} });
check(after.isError && /has ended/.test(after.content[0].text), "the personal address stops working once it ends");
await client.close();
ws.close();
console.log("Live sessions work end to end.");
