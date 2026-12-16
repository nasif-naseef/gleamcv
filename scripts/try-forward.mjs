// Tries the move from GitHub Pages to the home address in a real Chrome, with
// no network: the two real addresses are answered from the two local builds
// (build/ for the home address, build-forward/ for GitHub Pages).
//
//   npm run build && npm run build:forward && node scripts/try-forward.mjs
//
// Checks four visitors: one with a saved resume (and, after, the choices the
// forwarding page offers), one with nothing saved, one with a share link, and
// one with scripts off. Also a visitor whose browser hides the referrer.
// Needs Chrome or Chromium (SHORTLIST_CHROME=/path/to/chrome).
import { readFileSync, existsSync, statSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { launchBrowser } from "../engine/lib/browser.js";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const PAGES = "https://nasif-naseef.github.io";
const HOME = "https://shortlist-resume-mcp.shortlist-resume.workers.dev";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon", ".webp": "image/webp", ".woff2": "font/woff2", ".jpg": "image/jpeg", ".txt": "text/plain", ".xml": "application/xml" };

// Serves one origin from one folder. `base` strips the project folder on GitHub Pages.
function serve(context, origin, dir, { base = "", headers = {} } = {}) {
  return context.route(`${origin}/**`, (route) => {
    const url = new URL(route.request().url());
    let path = decodeURIComponent(url.pathname);
    if (base && path.startsWith(base)) path = path.slice(base.length - 1);
    let file = join(root, dir, path);
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
    if (!existsSync(file)) {
      const missing = join(root, dir, "404.html");
      return route.fulfill({ status: 404, contentType: "text/html", headers, body: existsSync(missing) ? readFileSync(missing) : "not found" });
    }
    return route.fulfill({ status: 200, contentType: TYPES[extname(file)] ?? "application/octet-stream", headers, body: readFileSync(file) });
  });
}

const resume = (name) => JSON.stringify({ mode: "professional", info: { name, subtitle: "Product Manager", userdesc: "", email: "", contact: "", address: "", github: "", linkedin: "", portfolio: "", photourl: "" }, experience: [{ postname: "Analyst", company: "Acme", from: "2020", to: "2022", expdesc: "Did things." }], education: [], skills: ["SQL"], theme: {} });

let failed = 0;
const check = (ok, what) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${what}`);
  if (!ok) failed++;
};

async function visitor(browser, { scripts = true, referrer = true, path = "/shortlist-resume/" } = {}) {
  const context = await browser.newContext({ javaScriptEnabled: scripts });
  await serve(context, PAGES, "build-forward", { base: "/shortlist-resume/", headers: referrer ? {} : { "referrer-policy": "no-referrer" } });
  await serve(context, HOME, "build");
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return { context, page, errors };
}

const browser = await launchBrowser();
try {
  // 1. A visitor with saved resumes: they arrive, and a copy stays with a way back.
  {
    const { context, page } = await visitor(browser);
    await page.goto(`${PAGES}/shortlist-resume/robots.txt`); // a page on that address that does not forward
    await page.evaluate(([a, b]) => {
      localStorage.setItem("resumes:index", JSON.stringify({ active: "main", items: [{ id: "main", name: "Ada" }, { id: "g2", name: "Grace" }] }));
      localStorage.setItem("resume:v2", a);
      localStorage.setItem("resume:v2:g2", b);
    }, [resume("Ada Lovelace"), resume("Grace Hopper")]);
    await page.goto(`${PAGES}/shortlist-resume/`);
    await page.waitForURL(`${HOME}/**`, { timeout: 15000 });
    await page.waitForSelector("text=Ada Lovelace", { timeout: 15000 }).catch(() => {});
    const index = await page.evaluate(() => JSON.parse(localStorage.getItem("resumes:index") || "null"));
    check(page.url().startsWith(HOME), "a visitor with resumes lands on the home address");
    check(index?.items?.length === 2, "both resumes arrived at the home address");
    check(!page.url().includes("#move="), "the move is taken out of the address");
    // Back on the old address: the choices, not a silent forward.
    await page.goto(`${PAGES}/shortlist-resume/`);
    await page.waitForSelector("#choices:not([hidden])", { timeout: 10000 }).catch(async (e) => {
      console.log("at", page.url(), await page.evaluate(() => JSON.stringify(Object.keys(localStorage))));
      throw e;
    });
    check(true, "a second visit to the old address offers the choices");
    await page.click("#delete");
    check(await page.isVisible("#sure"), "deleting asks first");
    await page.click("#keep");
    check((await page.evaluate(() => localStorage.getItem("resume:v2"))) !== null, "keeping leaves the old copy");
    await page.click("#delete");
    await page.click("#really");
    await page.waitForURL(`${HOME}/**`, { timeout: 15000 });
    await page.goto(`${PAGES}/shortlist-resume/`);
    await page.waitForURL(`${HOME}/**`, { timeout: 15000 });
    check(true, "after deleting the old copy the old address just forwards");
    await context.close();
  }
  // 2. Nothing saved: the pages keep their paths.
  {
    const { context, page } = await visitor(browser);
    await page.goto(`${PAGES}/shortlist-resume/welcome/privacy.html`);
    await page.waitForURL(`${HOME}/welcome/privacy.html`, { timeout: 15000 });
    check((await page.textContent("h1")).includes("Privacy"), "an old privacy link opens the privacy page at home");
    await page.goto(`${PAGES}/shortlist-resume/`);
    await page.waitForURL(`${HOME}/welcome/`, { timeout: 15000 });
    check(true, "a first visit to the old root ends on the landing page");
    await context.close();
  }
  // 3. A share link keeps working.
  {
    const { context, page } = await visitor(browser);
    const link = process.env.SHARE_LINK_PAYLOAD || "";
    if (link) {
      await page.goto(`${PAGES}/shortlist-resume/#r=${link}`);
      await page.waitForURL(`${HOME}/#r=*`, { timeout: 15000 });
      check(await page.waitForSelector("text=Save as PDF", { timeout: 15000 }).then(() => true, () => false), "a share link opens the shared page at home");
    } else console.log("skip a share link (set SHARE_LINK_PAYLOAD to the part after #r=)");
    await context.close();
  }
  // 4. Scripts off: a link, no loop.
  {
    const { context, page } = await visitor(browser, { scripts: false });
    await page.goto(`${PAGES}/shortlist-resume/`);
    check(page.url().startsWith(PAGES) && (await page.content()).includes(`${HOME}/`), "with scripts off the page stays and links to the new address");
    await context.close();
  }
  // 5. A browser that hides the referrer is asked before anything is added.
  {
    const { context, page } = await visitor(browser, { referrer: false });
    await page.goto(`${PAGES}/shortlist-resume/robots.txt`);
    await page.evaluate((a) => localStorage.setItem("resume:v2", a), resume("Ada Lovelace"));
    await page.goto(`${PAGES}/shortlist-resume/`);
    await page.waitForURL(`${HOME}/**`, { timeout: 15000 });
    const asked = await page.waitForSelector("text=from Shortlist's old address?", { timeout: 15000 }).then(() => true, () => false);
    check(asked, "with no referrer the editor asks before adding");
    await context.close();
  }
} finally {
  await browser.close();
}
process.exit(failed ? 1 : 0);
