// Temporary: screenshots of the Shortlist site for the design pass.
// node shots.mjs <base-url> <out-dir> <repo-dir>
import { chromium } from "playwright";
import { readFileSync, mkdirSync } from "node:fs";

const [base, out, repo] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const example = (m) => JSON.parse(readFileSync(`${repo}/engine/examples/${m}.json`, "utf8")).resume;
const browser = await chromium.launch();
const log = (...a) => console.log(...a);

async function page(width, height, { seed, mobile = false, motion = "reduce" } = {}) {
  const ctx = await browser.newContext({
    viewport: { width, height }, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile,
    serviceWorkers: "block", reducedMotion: motion,
  });
  if (seed) {
    await ctx.addInitScript((r) => {
      if (!sessionStorage.getItem("seeded")) {
        localStorage.clear();
        localStorage.setItem("resume:v2", JSON.stringify(r));
        localStorage.setItem("resumes:index", JSON.stringify({ active: "main", items: [{ id: "main", name: "" }] }));
        sessionStorage.setItem("seeded", "1");
      }
    }, seed);
  }
  return ctx.newPage();
}
async function shot(p, name, opts = {}) {
  try {
    await p.waitForTimeout(500);
    await p.screenshot({ path: `${out}/${name}.png`, ...opts });
    log("ok", name);
  } catch (e) { log("FAIL", name, e.message.split("\n")[0]); }
}
async function step(name, fn) {
  try { await fn(); } catch (e) { log("FAIL", name, e.message.split("\n")[0]); }
}
async function scrollThrough(p) {
  await p.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 400) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); }
    window.scrollTo(0, 0);
  });
  await p.waitForTimeout(600);
}

// Landing page
for (const [w, h, mobile, tag] of [[1440, 900, false, "1440"], [390, 844, true, "390"]]) {
  await step(`landing-${tag}`, async () => {
    const p = await page(w, h, { mobile });
    await p.goto(`${base}welcome/`, { waitUntil: "networkidle" });
    await shot(p, `landing-${tag}-top`);
    await scrollThrough(p);
    await shot(p, `landing-${tag}-full`, { fullPage: true });
    await p.context().close();
  });
}

// Empty editor
await step("editor-empty", async () => {
  const p = await page(1440, 900);
  await p.goto(base, { waitUntil: "networkidle" });
  await shot(p, "editor-1440-empty");
  await p.context().close();
});

for (const mode of ["student", "professional", "developer"]) {
  await step(`editor-${mode}`, async () => {
    const p = await page(1440, 900, { seed: example(mode) });
    await p.goto(base, { waitUntil: "networkidle" });
    await shot(p, `editor-1440-${mode}`);
    await p.context().close();
  });
  await step(`phone-${mode}`, async () => {
    const p = await page(390, 844, { seed: example(mode), mobile: true });
    await p.goto(base, { waitUntil: "networkidle" });
    await shot(p, `editor-390-${mode}-edit`);
    await p.getByRole("button", { name: "Preview", exact: true }).click();
    await shot(p, `editor-390-${mode}-preview`);
    await p.context().close();
  });
}

// Popovers and dialogs, on the Professional example
const pro = example("professional");
const panels = [
  ["theme", async (p) => p.getByRole("button", { name: "Theme", exact: true }).click()],
  ["gallery", async (p, mobile) => { if (mobile) await p.getByRole("button", { name: "Preview", exact: true }).click(); await p.locator(".tpl-trigger").first().click(); }],
  ["switcher", async (p) => p.getByRole("button", { name: /^Resume: / }).click()],
  ["share", async (p) => { await p.getByRole("button", { name: /^Resume: / }).click(); await p.getByRole("button", { name: /Share by link/ }).click(); }],
  ["letter", async (p) => p.getByRole("button", { name: "Cover letter", exact: true }).click()],
  ["jobs", async (p) => p.getByRole("button", { name: "Applications", exact: true }).click()],
  ["connect", async (p) => p.getByRole("button", { name: /Connect/ }).first().click()],
  ["arrange", async (p) => p.getByRole("button", { name: /Add & arrange/ }).first().click()],
];
for (const [name, open] of panels) {
  for (const [w, h, mobile, tag] of [[1440, 900, false, "1440"], [390, 844, true, "390"]]) {
    await step(`${name}-${tag}`, async () => {
      const p = await page(w, h, { seed: pro, mobile });
      await p.goto(base, { waitUntil: "networkidle" });
      await open(p, mobile);
      await shot(p, `${name}-${tag}`);
      await p.context().close();
    });
  }
}

// Shared view: take the link from the share dialog
await step("shared", async () => {
  const p = await page(1440, 900, { seed: pro });
  await p.goto(base, { waitUntil: "networkidle" });
  await p.getByRole("button", { name: /^Resume: / }).click();
  await p.getByRole("button", { name: /Share by link/ }).click();
  const link = await p.locator("input[readonly], textarea[readonly]").first().inputValue();
  await p.context().close();
  for (const [w, h, mobile, tag] of [[1440, 900, false, "1440"], [390, 844, true, "390"]]) {
    const q = await page(w, h, { mobile });
    await q.goto(link, { waitUntil: "networkidle" });
    await shot(q, `shared-${tag}`);
    await q.context().close();
  }
});

// Right to left: the page in Arabic
await step("rtl", async () => {
  const r = example("developer");
  r.theme = { ...(r.theme || {}), language: "ar" };
  for (const [w, h, mobile, tag] of [[1440, 900, false, "1440"], [390, 844, true, "390"]]) {
    const p = await page(w, h, { seed: r, mobile });
    await p.goto(base, { waitUntil: "networkidle" });
    if (mobile) await p.getByRole("button", { name: "Preview", exact: true }).click();
    await shot(p, `rtl-${tag}`);
    await p.context().close();
  }
});

await browser.close();
