// Tries GitHub Pages as the landing page against the live sites, in Chrome:
// node hosted/scripts/try-move.mjs <pages-url> <editor-url> <out-dir>
// 1. A new visitor to the old editor address lands on the landing page, whose
//    "Open the editor" goes to the editor's address.
// 2. A share link on GitHub Pages opens on the editor's address.
// 3. Someone with a resume saved on GitHub Pages gets the move offer; the move
//    opens the editor in a new tab with that resume in it, and the old address
//    then opens the new one.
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
const lines = ["# GitHub Pages as the landing page, tried live", "", `Landing: ${pages}`, `Editor: ${editor}`, ""];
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
    check(page.url() === `${pages}welcome/`, `a new visitor to ${pages} lands on the landing page (${page.url()})`);
    const href = await page.locator('a.btn--primary', { hasText: "Open the editor" }).first().getAttribute("href");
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
    check(page.url().startsWith(editor), `a share link on GitHub Pages opens on the editor's address (${page.url().slice(0, 60)}…)`);
    const name = example.resume.info.name;
    check(await page.getByText(name).first().isVisible(), `the shared resume shows (${name})`);
    await context.close();
  }

  // 3. A resume saved on GitHub Pages, moved.
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 860 } });
    const page = await context.newPage();
    const person = "Robin Example-Move";
    await page.goto(`${pages}welcome/`, { waitUntil: "domcontentloaded" });
    await page.evaluate((name) => {
      const empty = { info: { name } };
      localStorage.setItem("resume:v2", JSON.stringify(empty));
    }, person);
    await page.goto(pages, { waitUntil: "networkidle" });
    check(page.url() === pages, "with a resume saved there, the old address keeps the editor");
    const banner = page.getByRole("region", { name: "Shortlist's editor has a new address" });
    check(await banner.isVisible(), "it offers to move the resumes");
    await page.screenshot({ path: join(out, "move-2-offer.png") });
    const [tab] = await Promise.all([context.waitForEvent("page"), banner.getByRole("button", { name: "Move my resumes" }).click()]);
    await banner.getByText(/Moved 1 resume/).waitFor({ timeout: 30000 });
    check(true, "the old address says the resume moved");
    await page.screenshot({ path: join(out, "move-3-moved.png") });
    await tab.waitForLoadState("networkidle");
    check(tab.url() === editor, `the new tab is the editor's address (${tab.url()})`);
    const names = await tab.evaluate(() => JSON.parse(localStorage.getItem("resumes:index") || "{}").items?.map((i) => i.name));
    check(Array.isArray(names) && names.some((n) => n.includes(person)), `the moved resume is in the editor there (${JSON.stringify(names)})`);
    await tab.screenshot({ path: join(out, "move-4-editor.png") });
    const again = await context.newPage();
    await again.goto(pages, { waitUntil: "networkidle" });
    check(again.url().startsWith(editor), "after the move, the old address opens the new one");
    await context.close();
  }
} catch (error) {
  check(false, `stopped: ${error.message}`);
} finally {
  await browser.close();
}
await writeFile(join(out, "move-report.md"), lines.join("\n") + "\n");
if (failed) process.exit(1);
console.log("GitHub Pages as the landing page works end to end.");
