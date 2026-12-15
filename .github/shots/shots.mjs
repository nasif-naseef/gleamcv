// Temporary: screenshots for the icon and landing work, in a real Chrome.
import { chromium } from "playwright-core";
import { readFileSync, existsSync } from "node:fs";
const jobs = JSON.parse(readFileSync("../.github/shots/jobs.json", "utf8"));
const browser = await chromium.launch({ channel: "chrome" });
for (const j of jobs) {
  const context = await browser.newContext({ viewport: { width: j.w, height: j.h }, deviceScaleFactor: j.dpr || 1, colorScheme: j.scheme || "light" });
  if (j.resume) {
    const r = JSON.parse(readFileSync(j.resume, "utf8")).resume;
    if (j.template) r.theme = { ...r.theme, template: j.template };
    await context.addInitScript((s) => localStorage.setItem("resume:v2", s), JSON.stringify(r));
  }
  const page = await context.newPage();
  page.on("pageerror", (e) => console.log("pageerror", j.name, e.message));
  page.on("console", (m) => m.type() === "error" && console.log("console", j.name, m.text()));
  try {
    await page.goto(j.url, { waitUntil: "networkidle" });
    await page.waitForTimeout(j.wait || 800);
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
      await page.screenshot({ path: `../out/${j.name}.${j.type || "png"}`, fullPage: !!j.full, ...(j.type === "jpeg" ? { quality: 80 } : {}) });
    }
  } catch (e) { console.log("ERR", j.name, e.message); }
  await context.close();
}
await browser.close();
