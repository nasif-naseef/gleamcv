// Temporary: screenshots for the icon and landing work, in a real Chrome.
import { chromium } from "playwright-core";
import { readFileSync, existsSync } from "node:fs";
const jobs = JSON.parse(readFileSync("../.github/shots/jobs.json", "utf8"));
const browser = await chromium.launch({ channel: "chrome" });
// Contact sheet: one page per template id, the resume's first A4 page only.
for (const j of jobs.filter((x) => x.sheet)) {
  const { mkdirSync } = await import("node:fs");
  mkdirSync(`../out/${j.name}`, { recursive: true });
  const r = JSON.parse(readFileSync(j.resume, "utf8")).resume;
  const context = await browser.newContext({ viewport: { width: 1600, height: 1600 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  page.on("pageerror", (e) => console.log("pageerror", j.name, e.message));
  await page.goto(j.url, { waitUntil: "networkidle" });
  for (const id of j.ids) {
    try {
      await page.evaluate(([s, id]) => { const v = JSON.parse(s); v.theme = { ...v.theme, template: id, styledFor: id === "card" ? "rail" : "card", styles: {} }; localStorage.setItem("resume:v2", JSON.stringify(v)); }, [JSON.stringify(r), id]);
      await page.reload({ waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(1500);
      await page.locator(".resume").first().screenshot({ path: `../out/${j.name}/${id}.jpg`, type: "jpeg", quality: 80 });
    } catch (e) { console.log("ERR", j.name, id, e.message); }
  }
  await context.close();
}
for (const j of jobs.filter((x) => !x.sheet)) {
  const context = await browser.newContext({ viewport: { width: j.w, height: j.h }, deviceScaleFactor: j.dpr || 1, colorScheme: j.scheme || "light" });
  if (j.resume) {
    const r = JSON.parse(readFileSync(j.resume, "utf8")).resume;
    if (j.template) r.theme = { ...r.theme, template: j.template };
    if (j.letter) r.letter = { date: "2 December 2026", recipient: "Priya Raman", company: "Harbourline", address: "London, UK", greeting: "Dear Priya,", body: "I'm applying for the Senior Product Manager role on the Payments team. At Ledgerline I own invoicing for 4,000 business customers, and last year our smart-retries launch cut failed payments by 31%.\n\nHarbourline's move into recurring billing is the problem I most want to work on next. I'd bring the habit of small, measured bets, and the customer interviews that decide which bets to make.\n\nI'd be glad to talk about the role.", closing: "Kind regards," };
    await context.addInitScript((s) => localStorage.setItem("resume:v2", s), JSON.stringify(r));
  }
  if (j.jobs) await context.addInitScript((s) => localStorage.setItem("jobs:v1", s), JSON.stringify([
    { id: "a1", status: "interview", company: "Harbourline", role: "Senior Product Manager", date: "2026-12-02", link: "", notes: "Second interview on Friday", resume: "", ad: "" },
    { id: "a2", status: "applied", company: "Northwind Pay", role: "Product Manager, Billing", date: "2026-11-28", link: "", notes: "", resume: "", ad: "" },
    { id: "a3", status: "wishlist", company: "Tessera", role: "Group Product Manager", date: "", link: "", notes: "Applications open in January", resume: "", ad: "" },
    { id: "a4", status: "offer", company: "Fenwick & Co", role: "Product Lead", date: "2026-11-10", link: "", notes: "", resume: "", ad: "" },
    { id: "a5", status: "rejected", company: "Quayside", role: "Senior PM, Growth", date: "2026-10-30", link: "", notes: "", resume: "", ad: "" }]));
  const page = await context.newPage();
  page.on("pageerror", (e) => console.log("pageerror", j.name, e.message));
  page.on("console", (m) => m.type() === "error" && console.log("console", j.name, m.text()));
  try {
    await page.goto(j.url, { waitUntil: "networkidle" });
    await page.waitForTimeout(j.wait || 800);
    if (j.scrollthrough) { const H = await page.evaluate(() => document.body.scrollHeight); for (let y = 0; y < H; y += 400) { await page.evaluate((v) => window.scrollTo(0, v), y); await page.waitForTimeout(120); } await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(800); }
    for (const a of j.actions || []) {
      if (a.click) await page.getByRole(a.role || "button", { name: new RegExp(a.click) }).first().click();
      if (a.eval) console.log("EVAL", j.name, JSON.stringify(await page.evaluate(a.eval)));
      if (a.scroll !== undefined) await page.evaluate((y) => window.scrollTo(0, y), a.scroll);
      await page.waitForTimeout(a.wait || 500);
    }
    if (j.icons) {
      for (const f of j.icons) {
        const svg = readFileSync(f.src, "utf8");
        for (const s of f.sizes) {
          const p2 = await context.newPage();
          await p2.setViewportSize({ width: s, height: s });
          await p2.setContent(`<style>html,body{margin:0;background:${f.bg || "transparent"}}svg{display:block;width:${f.inset ? s * 0.8 : s}px;height:${f.inset ? s * 0.8 : s}px;margin:${f.inset ? s * 0.1 : 0}px}</style>${svg}`);
          await p2.screenshot({ path: `../out/${f.out}-${s}.png`, omitBackground: !f.bg });
          await p2.close();
        }
      }
    } else {
      const opts = { path: `../out/${j.name}.${j.type === "jpeg" ? "jpg" : "png"}`, ...(j.type === "jpeg" ? { quality: 90, type: "jpeg" } : {}) };
      if (j.selector) await page.locator(j.selector).first().screenshot(opts);
      else await page.screenshot({ ...opts, fullPage: !!j.full });
    }
  } catch (e) { console.log("ERR", j.name, e.message); }
  await context.close();
}
await browser.close();
