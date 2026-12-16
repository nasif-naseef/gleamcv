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

// Pictures for the landing page (raw PNG at 2x; converted to webp by hand)
await step("landing-assets", async () => {
  const specs = [
    ["asset-hero-professional", 1000, 760, false, "professional", null],
    ["asset-desktop-developer", 1280, 800, false, "developer", null],
    ["asset-phone-professional", 390, 844, true, "professional", null],
    ["asset-phone-professional-preview", 390, 844, true, "professional", "preview"],
    ["asset-gallery", 1200, 820, false, "professional", "gallery"],
  ];
  for (const [name, w, h, mobile, mode, what] of specs) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: mobile, hasTouch: mobile, serviceWorkers: "block", reducedMotion: "reduce" });
    await ctx.addInitScript((r) => {
      if (!sessionStorage.getItem("seeded")) {
        localStorage.clear();
        localStorage.setItem("resume:v2", JSON.stringify(r));
        localStorage.setItem("resumes:index", JSON.stringify({ active: "main", items: [{ id: "main", name: "" }] }));
        sessionStorage.setItem("seeded", "1");
      }
    }, example(mode));
    const p = await ctx.newPage();
    try {
      await p.goto(base, { waitUntil: "networkidle" });
      if (what === "preview") await p.getByRole("button", { name: "Preview", exact: true }).click();
      if (what === "gallery") await p.locator(".tpl-trigger").first().click();
      await p.waitForTimeout(900);
      await p.screenshot({ path: `${out}/${name}.png` });
      log("ok", name);
    } catch (e) { log("FAIL", name, e.message.split("\n")[0]); }
    await ctx.close();
  }
});

// Icon concepts: each at 128, 64, 32 and 16 px, on a light and a dark tab
await step("icons", async () => {
  const { readdirSync } = await import("node:fs");
  const dir = `${repo}/docs/brand/concepts-2026-12`;
  const files = readdirSync(dir).filter((f) => f.endsWith(".svg")).sort();
  const row = (svg, bg) => `<div style="display:flex;gap:24px;align-items:center;padding:20px;background:${bg}">${[128, 64, 32, 16].map((n) => `<div style="width:${n}px;height:${n}px">${svg.replace("<svg ", `<svg width="${n}" height="${n}" `)}</div>`).join("")}</div>`;
  const html = files.map((f) => { const svg = readFileSync(`${dir}/${f}`, "utf8"); return `<section style="display:flex;align-items:center;gap:0;border-bottom:1px solid #ccc"><p style="width:200px;font:14px system-ui;margin:0 20px">${f}</p>${row(svg, "#ffffff")}${row(svg, "#202124")}</section>`; }).join("");
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 900 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  await p.setContent(`<body style="margin:0">${html}</body>`);
  await p.screenshot({ path: `${out}/icon-concepts.png`, fullPage: true });
  await ctx.close();
  log("ok icons");
});

// Brand exports from docs/brand (icons and the share image)
await step("brand", async () => {
  const { pathToFileURL } = await import("node:url");
  const icons = [["icon.svg", 512, "logo512"], ["icon.svg", 192, "logo192"], ["icon-maskable.svg", 512, "maskable-512"], ["icon-square.svg", 180, "apple-touch-icon"], ["icon.svg", 1024, "icon-1024"], ["icon.svg", 48, "fav-48"], ["icon.svg", 32, "fav-32"], ["icon.svg", 16, "fav-16"]];
  for (const [src, size, name] of icons) {
    const ctx = await browser.newContext({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
    const p = await ctx.newPage();
    const svg = readFileSync(`${repo}/docs/brand/${src}`, "utf8");
    await p.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
    await p.screenshot({ path: `${out}/brand-${name}.png`, omitBackground: true });
    await ctx.close();
  }
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  await p.goto(pathToFileURL(`${repo}/docs/brand/share.html`).href, { waitUntil: "networkidle" });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(500);
  await p.screenshot({ path: `${out}/brand-share.png`, clip: { x: 0, y: 0, width: 1200, height: 630 } });
  await ctx.close();
  log("ok brand");
});

await browser.close();
