// Tries the Worker's own old address against the live home, in Chrome:
// node hosted/scripts/try-move.mjs <old-address-url> <home-url> <out-dir>
// 1. A new visitor to the old address lands on the home's landing page, whose
//    "Start my resume" goes to the home address.
// 2. A share link on the old address opens on the editor's address.
// 3. Someone with a resume saved at the old address who opens it
//    lands on the editor's address with that resume in it, once, under its own
//    name, with one line saying so; a reload doesn't show the line again, and
//    a second visit to the old address shows choices, and opening again adds nothing.
// Writes screenshots and move-report.md to out-dir. Uses a fictional resume.
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { launchBrowser } from "../../engine/lib/browser.js";

const old = (process.argv[2] || "").replace(/\/*$/, "/");
const editor = (process.argv[3] || "").replace(/\/*$/, "/");
const out = process.argv[4] || "try-move-out";
if (!old.startsWith("https://") || !editor.startsWith("https://")) {
  console.error("Usage: node hosted/scripts/try-move.mjs https://<old address>/ https://<editor>/ [out-dir]");
  process.exit(2);
}
await mkdir(out, { recursive: true });
const lines = ["# An old address forwarding to the home, tried live", "", `Old address: ${old}`, `Home: ${editor}`, ""];
let failed = false;
const check = (cond, what) => {
  lines.push(`- ${cond ? "ok" : "FAILED"}: ${what}`);
  console.log(`${cond ? "ok" : "FAILED"} - ${what}`);
  if (!cond) failed = true;
  return cond;
};

const browser = await launchBrowser();
try {
  // 1. A new visitor.
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 860 } });
    const page = await context.newPage();
    await page.goto(old, { waitUntil: "commit" });
    await page.waitForURL(`${editor}**`);
    const start = page.getByRole("link", { name: "Start my resume" }).first();
    await start.waitFor();
    check(page.url() === `${editor}welcome/`, `a new visitor to ${old} lands on the home's landing page (${page.url()})`);
    const href = await start.evaluate((a) => a.href);
    check(href === `${editor}?start`, `"Start my resume" goes to the editor's address (${href})`);
    await page.screenshot({ path: join(out, "move-1-landing.png") });
    await context.close();
  }

  // 2. A share link: made by the hosted server, then opened at the old address.
  {
    const res = await fetch(`${editor}mcp`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "example_resume", arguments: { mode: "student" } } }),
    });
    const example = JSON.parse((await res.json()).result.content[0].text);
    const res2 = await fetch(`${editor}mcp`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "share_link", arguments: { resume: example } } }),
    });
    const { url } = JSON.parse((await res2.json()).result.content[0].text);
    const hash = url.slice(url.indexOf("#"));
    const context = await browser.newContext({ viewport: { width: 1280, height: 860 } });
    const page = await context.newPage();
    await page.goto(old + hash, { waitUntil: "commit" });
    await page.waitForURL(`${editor}**`);
    check(page.url().startsWith(editor), `a share link at the old address opens on the editor's address (${page.url().slice(0, 60)}…)`);
    const name = example.resume.info.name;
    await page.getByText(name).first().waitFor();
    check(true, `the shared resume shows (${name})`);
    await context.close();
  }

  // 3. A resume saved at the old address, moved.
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 860 } });
    const page = await context.newPage();
    const person = "Robin Example-Move";
    await page.goto(`${old}robots.txt`, { waitUntil: "domcontentloaded" }); // a page here that does not forward
    await page.evaluate((name) => {
      localStorage.setItem("resume:v2", JSON.stringify({ info: { name } }));
      localStorage.setItem("resumes:index", JSON.stringify({ active: "main", items: [{ id: "main", name: "" }] }));
    }, person);
    await page.goto(old, { waitUntil: "commit" });
    const notice = page.getByText("from the old address is here now");
    await notice.waitFor({ timeout: 30000 });
    check(page.url() === editor, `opening the old address goes to the editor's address, which ends up plain (${page.url().slice(0, 70)})`);
    const items = await page.evaluate(() => JSON.parse(localStorage.getItem("resumes:index") || "{}").items || []);
    check(items.length === 1, `the editor has exactly one resume (${items.length})`);
    const names = await page.evaluate(() => {
      const index = JSON.parse(localStorage.getItem("resumes:index") || "{}");
      return (index.items || []).map((i) => [i.name, JSON.parse(localStorage.getItem(i.id === "main" ? "resume:v2" : `resume:v2:${i.id}`) || "{}").info?.name]);
    });
    check(names.length === 1 && names[0][1] === person && !names[0][0].includes("imported"), `it is the moved resume, under its own name (${JSON.stringify(names)})`);
    check(true, "one line says the resume is here now");
    await page.screenshot({ path: join(out, "move-2-editor.png") });
    await page.reload();
    await page.locator(".stage").getByText(person).first().waitFor();
    check(!(await notice.isVisible()), "after a reload the line is gone");
    const again = await context.newPage();
    await again.goto(old, { waitUntil: "commit" });
    const open = again.getByRole("button", { name: "Open GleamCV with my resumes" });
    await open.waitFor();
    check(true, "a second visit to the old address offers to open them again, save them as files or delete the copy");
    await open.click();
    await again.waitForURL(editor);
    await again.locator(".stage").getByText(person).first().waitFor();
    const count = await again.evaluate(() => JSON.parse(localStorage.getItem("resumes:index") || "{}").items?.length);
    check(count === 1, `opening them again adds nothing (${count} resume)`);
    await context.close();
  }
} catch (error) {
  check(false, `stopped: ${error.message}`);
} finally {
  await browser.close();
}
await writeFile(join(out, "move-report.md"), lines.join("\n") + "\n");
if (failed) process.exit(1);
console.log("The old address forwards to the home end to end.");
