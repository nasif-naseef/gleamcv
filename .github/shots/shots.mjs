// Temporary: screenshots of the template gallery in a real Chrome.
import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
const url = process.argv[2];
const example = JSON.parse(readFileSync("engine/examples/professional.json", "utf8")).resume;
const browser = await chromium.launch({ channel: "chrome" });
async function shot(name, { width, height, resume, action }) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  if (resume) await context.addInitScript((r) => localStorage.setItem("resume:v2", r), JSON.stringify(resume));
  const page = await context.newPage();
  page.on("pageerror", (e) => console.log("pageerror", name, e.message));
  page.on("console", (m) => m.type() === "error" && console.log("console", name, m.text()));
  await page.goto(url);
  await page.waitForTimeout(800);
  await action(page);
  await page.waitForTimeout(600);
  await page.screenshot({ path: `out/ui-${name}.png` });
  await context.close();
}
const openGallery = (p) => p.getByRole("button", { name: /Change template/ }).click();
await shot("gallery-own", { width: 1366, height: 900, resume: example, action: openGallery });
await shot("probe", { width: 1366, height: 900, resume: example, action: async (p) => { await openGallery(p); await p.waitForTimeout(500); console.log("PROBE", JSON.stringify(await p.evaluate(() => { const d = document.querySelector(".tpl-dialog"); const b = getComputedStyle(d, "::backdrop"); return { modal: d.matches(":modal"), open: d.open, bg: b.backgroundColor, op: b.opacity, disp: b.display, dop: getComputedStyle(d).opacity }; }))); } });
await shot("gallery-empty", { width: 1366, height: 900, action: openGallery });
await shot("gallery-scrolled", { width: 1366, height: 900, resume: example, action: async (p) => { await openGallery(p); await p.locator(".tpl-body").evaluate((e) => e.scrollTo(0, 620)); } });
await shot("gallery-phone", { width: 390, height: 844, resume: example, action: async (p) => { const b = p.getByRole("button", { name: "Preview" }); if (await b.count()) await b.first().click(); await openGallery(p); } });
await shot("theme-panel", { width: 1366, height: 900, resume: example, action: (p) => p.getByRole("button", { name: "Theme" }).click() });
await shot("app", { width: 1366, height: 900, resume: { ...example, theme: { ...example.theme, template: "ledger" } }, action: async () => {} });
await browser.close();
