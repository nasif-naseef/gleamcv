// Tries "Connect your AI" on the deployed editor the way a person would, with
// a real MCP client as the agent: node hosted/scripts/try-connect.mjs <url> <out-dir>
// Opens a fictional resume in the editor in Chrome, starts a live session from
// the button, connects to /mcp with the session code with the MCP SDK's client, edits
// the resume as an agent, checks the open page shows the edit to keep or undo,
// then ends the session. Writes screenshots and connect-report.md to out-dir.
// Needs Chrome (as try-live.mjs does) and the root npm install.
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { launchBrowser } from "../../engine/lib/browser.js";

const base = (process.argv[2] || "").replace(/\/+$/, "");
const out = process.argv[3] || "try-connect-out";
if (!/^(https:\/\/|http:\/\/(localhost|127\.0\.0\.1)[:/])/.test(base + "/")) {
  console.error("Usage: node hosted/scripts/try-connect.mjs https://<worker address> [out-dir]");
  process.exit(2);
}
await mkdir(out, { recursive: true });
const lines = ["# Connect your AI, tried on the live editor", "", `Address: ${base}/`, ""];
let failed = false;
const check = (cond, what) => {
  lines.push(`- ${cond ? "ok" : "FAILED"}: ${what}`);
  console.log(`${cond ? "ok" : "FAILED"} - ${what}`);
  if (!cond) failed = true;
  return cond;
};

// A fictional resume, opened in the editor from a share link.
let id = 0;
const rpc = async (method, params) => {
  const res = await fetch(`${base}/mcp`, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: ++id, method, ...(params ? { params } : {}) }),
  });
  return (await res.json()).result;
};
const tool = async (name, args) => JSON.parse((await rpc("tools/call", { name, arguments: args })).content[0].text);
const example = await tool("example_resume", { mode: "professional" });
const { url: shareUrl } = await tool("share_link", { resume: example });
const person = example.resume.info.name;

const browser = await launchBrowser();
const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
const shot = (name) => page.screenshot({ path: join(out, name) });
try {
  await page.goto(shareUrl, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /make a copy to edit/i }).click();
  const connect = page.getByRole("button", { name: "Connect AI" });
  await connect.waitFor();
  const sheet = page.locator(".stage");
  await sheet.getByText(person, { exact: false }).first().waitFor();
  check(true, `the editor opens ${person}'s resume from a share link`);

  await connect.click();
  await page.getByRole("button", { name: "Start a session" }).click();
  const address = page.getByLabel("GleamCV's address");
  await address.waitFor();
  const mcp = await address.inputValue();
  check(mcp === `${base}/mcp`, "the page gives the one address to add");
  const message = await page.getByLabel("The message for your AI").inputValue();
  const session = message.match(/session code: ([0-9a-z]{20})$/m)?.[1];
  check(Boolean(session), "the message to paste holds a session code");
  await page.getByText(/^Ready\. Waiting for your AI/).waitFor();
  check(true, "the page is live and does not claim an AI has come");
  await shot("1-connect.png");
  await page.getByRole("button", { name: "Back to my resume" }).click();
  // Ask about one part: the session hears it, and the copied message says the same.
  await page.getByRole("navigation", { name: "Sections" }).getByRole("button", { name: "Skills" }).click();
  await page.getByRole("button", { name: "Ask your AI about this" }).click();
  await page.locator(".ask-ai .ask-note, .ask-ai .notice").first().waitFor();
  await shot("1b-ask.png");

  // The agent.
  const client = new Client({ name: "gleamcv-try-connect", version: "1" });
  await client.connect(new StreamableHTTPClientTransport(new URL(mcp)));
  const { tools } = await client.listTools();
  check(tools.some((t) => t.name === "get_resume") && tools.some((t) => t.name === "update_resume"), `the agent sees ${tools.length} tools, get_resume and update_resume among them`);
  const read = JSON.parse((await client.callTool({ name: "get_resume", arguments: { session } })).content[0].text);
  check(read.resume.info.name === person, "get_resume reads the resume open on the page");
  check(read.asking?.part === "skills", "get_resume says which part the person asked about");
  await page.getByText(/Your AI opened this resume at/).waitFor({ timeout: 10000 });
  check(true, "the page says the AI has opened the resume");
  const subtitle = "Senior Data Analyst · SQL, dbt and Looker";
  const edited = { ...read.resume, info: { ...read.resume.info, subtitle } };
  const saved = JSON.parse((await client.callTool({ name: "update_resume", arguments: { session, resume: edited, version: read.version } })).content[0].text);
  check(saved.ok && saved.pageOpen, "update_resume saves and the page is open");

  await page.getByRole("button", { name: /to review/i }).click({ timeout: 10000 });
  await page.getByRole("list", { name: "Changes" }).waitFor();
  check(true, "the open page shows the agent's edit to keep or undo");
  // innerText follows the template's CSS, which may set the title in capitals.
  const preview = (await sheet.innerText()).toLowerCase();
  check(preview.includes(subtitle.toLowerCase()), "the preview shows the new title");
  await shot("2-agent-edit-on-the-page.png");

  // The person keeps it; the page's state goes back to the session.
  await page.getByRole("button", { name: /^keep all$/i }).click();
  await page.getByText("Nothing to review.", { exact: false }).waitFor();
  await page.getByRole("button", { name: "Back to my resume" }).click();
  await connect.click();
  await page.getByRole("button", { name: "Stop the session" }).click();
  await page.getByRole("button", { name: "Start a session" }).waitFor();
  const after = await client.callTool({ name: "get_resume", arguments: { session } });
  check(after.isError && /has ended/.test(after.content[0].text), "after Stop, the session code stops working");
  await client.close();
} catch (error) {
  check(false, `stopped: ${error.message.split("\n")[0]}`);
  await shot("error.png").catch(() => {});
} finally {
  await browser.close();
}
await writeFile(join(out, "connect-report.md"), `${lines.join("\n")}\n`);
if (failed) process.exit(1);
console.log("Connect your AI works on the live editor.");
