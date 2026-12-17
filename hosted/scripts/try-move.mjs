// Tries an old address (GitHub Pages, or the Worker's own) against the live
// home, in Chrome:
// node hosted/scripts/try-move.mjs <old-address-url> <home-url> <out-dir>
// 1. A new visitor to the old address lands on the home's landing page, whose
//    "Open the editor" goes to the home address.
// 2. A share link on GitHub Pages opens on the editor's address.
// 3. Someone with a resume saved on GitHub Pages who opens the old address
//    lands on the editor's address with that resume in it, once, under its own
//    name, with one line saying so; a reload doesn't show the line again, and
//    the old address then opens the new one.
// Writes screenshots and move-report.md to out-dir. Uses a fictional resume.
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { launchBrowser } from "../../engine/lib/browser.js";

const pages = (process.argv[2] || "").replace(/\/*$/, "/");
const editor = (process.argv[3] || "").replace(/\/*$/, "/");
const out = process.argv[4] || "try-move-out";
if (!pages.startsWith("https://") || !editor.startsWith("https://")) {
  console.error("Usage: node hosted/scripts/try-move.mjs https://<pages>/ https://<editor>/ [out-dir]");
  process.exit(2);
}
await mkdir(out, { recursive: true });
const lines = ["# An old address forwarding to the home, tried live", "", `Old address: ${pages}`, `Home: ${editor}`, ""];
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
    await page.goto(pages, { waitUntil: "networkidle" });
    check(page.url() === `${editor}welcome/`, `a new visitor to ${pages} lands on the home's landing page (${page.url()})`);
    const href = await page.locator('a.btn--primary', { hasText: "Open the editor" }).first().evaluate((a) => a.href);
    check(href === editor, `"Open the editor" goes to the editor's address (${href})`);
    await page.screenshot({ path: join(out, "move-1-landing.png") });
    await context.close();
  }

  // 2. A share link on GitHub Pages: made by the hosted server, then sent via Pages.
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
    await page.goto(pages + hash, { waitUntil: "networkidle" });
    check(page.url().startsWith(editor), `a share link at the old address opens on the editor's address (${page.url().slice(0, 60)}…)`);
    const name = example.resume.info.name;
    check(await page.getByText(name).first().isVisible(), `the shared resume shows (${name})`);
    await context.close();
  }

  // 3. A resume saved on GitHub Pages, moved.
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 860 } });
    const page = await context.newPage();
    const person = "Robin Example-Move";
    await page.goto(`${pages}robots.txt`, { waitUntil: "domcontentloaded" }); // a page here that does not forward
    await page.evaluate((name) => {
      localStorage.setItem("resume:v2", JSON.stringify({ info: { name } }));
      localStorage.setItem("resumes:index", JSON.stringify({ active: "main", items: [{ id: "main", name: "" }] }));
    }, person);
    await page.goto(pages);
    await page.waitForURL((url) => url.href.startsWith(editor), { timeout: 30000 });
    await page.waitForLoadState("networkidle");
    check(page.url() === editor, `opening the old address goes to the editor's address, which ends up plain (${page.url().slice(0, 70)})`);
    const items = await page.evaluate(() => JSON.parse(localStorage.getItem("resumes:index") || "{}").items || []);
    check(items.length === 1, `the editor has exactly one resume (${items.length})`);
    const names = await page.evaluate(() => {
      const index = JSON.parse(localStorage.getItem("resumes:index") || "{}");
      return (index.items || []).map((i) => [i.name, JSON.parse(localStorage.getItem(i.id === "main" ? "resume:v2" : `resume:v2:${i.id}`) || "{}").info?.name]);
    });
    check(names.length === 1 && names[0][1] === person && !names[0][0].includes("imported"), `it is the moved resume, under its own name (${JSON.stringify(names)})`);
    const notice = page.getByRole("status").filter({ hasText: "from the old address is here now" });
    check(await notice.isVisible(), "one line says the resume is here now");
    await page.screenshot({ path: join(out, "move-2-editor.png") });
    await page.reload({ waitUntil: "networkidle" });
    check(!(await notice.isVisible()), "after a reload the line is gone");
    const again = await context.newPage();
    await again.goto(pages, { waitUntil: "networkidle" });
    check(again.url() === editor, `the old address now opens the new one, with nothing added (${again.url().slice(0, 70)})`);
    const count = await again.evaluate(() => JSON.parse(localStorage.getItem("resumes:index") || "{}").items?.length);
    check(count === 1, `still one resume (${count})`);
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
