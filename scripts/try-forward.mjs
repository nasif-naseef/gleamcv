// Tries the move from the two old addresses to the home address in a real
// Chrome, with no network. The three real addresses (app/src/site.js) are
// answered by one local HTTPS server that picks the site by the Host header,
// and Chrome is told to resolve those names to it:
//
//   home                gleamcv.pages.dev                     build/ (the app)
//   GitHub Pages        nasif-naseef.github.io/shortlist-resume/   build-forward/
//   the Worker address  shortlist-resume-mcp.shortlist-resume.workers.dev   build-forward-worker/
//
//   npm run build && npm run build:forward && npm run build:forward:worker && node scripts/try-forward.mjs
//
// Visitors: someone new, with saved resumes at each old address, at both at
// once (the same resumes carried once already), with a share link at each,
// with scripts off, with the browser hiding the referrer, and with the old
// installed offline copy at each old address. The home answers like Pages
// does: .html addresses redirect to the plain address, a missing page is a
// real 404 with 404.html. Needs Chrome or Chromium (GLEAMCV_CHROME=/path) and openssl.
// Set TMPDIR to a short path if Chrome says "Socket path too long".
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { createServer } from "node:https";
import { tmpdir } from "node:os";
import { extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const { EDITOR_URL, OLD_HOMES } = await import(join(root, "app/src/site.js"));
const HOME_HOST = new URL(EDITOR_URL).host;
const GITHUB = OLD_HOMES[0];
const WORKER = OLD_HOMES[1];
const HOME = EDITOR_URL.replace(/\/$/, "");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon", ".webp": "image/webp", ".woff2": "font/woff2", ".jpg": "image/jpeg", ".txt": "text/plain", ".xml": "application/xml" };

for (const dir of ["build", "build-forward", "build-forward-worker"]) {
  if (!existsSync(join(root, dir, "index.html"))) {
    console.error(`${dir}/ is missing: run npm run build, npm run build:forward and npm run build:forward:worker first.`);
    process.exit(2);
  }
}

// What each address serves right now. "app" stands for the old editor an
// installed offline copy came from (the same build, served from the old address).
const serving = { github: "build-forward", worker: "build-forward-worker" };
// A browser setting that sends no referrer: the old servers say so in a header.
let hideReferrer = false;

function respond(res, status, type, body, headers = {}) {
  res.writeHead(status, { "content-type": type, "cache-control": "no-cache", ...(hideReferrer ? { "referrer-policy": "no-referrer" } : {}), ...headers });
  res.end(body);
}

function fromFolder(res, dir, path, { pretty = false } = {}) {
  let file = join(root, dir, path);
  if (pretty) {
    // Cloudflare Pages: /x.html goes to /x, /dir goes to /dir/, /x serves x.html.
    if (path.endsWith("/index.html")) return respond(res, 308, "text/plain", "", { location: path.slice(0, -"index.html".length) });
    if (path.endsWith(".html")) return respond(res, 308, "text/plain", "", { location: path.slice(0, -".html".length) });
    if (existsSync(file) && statSync(file).isDirectory() && !path.endsWith("/")) return respond(res, 308, "text/plain", "", { location: `${path}/` });
    if (!existsSync(file) && existsSync(`${file}.html`)) file = `${file}.html`;
  }
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
  if (!existsSync(file)) {
    const missing = join(root, dir, "404.html");
    return respond(res, 404, "text/html", existsSync(missing) ? readFileSync(missing) : "not found");
  }
  return respond(res, 200, TYPES[extname(file)] ?? "application/octet-stream", readFileSync(file));
}

function handler(req, res) {
  const host = (req.headers.host || "").replace(/:\d+$/, "");
  const url = new URL(req.url, `https://${host}`);
  const path = decodeURIComponent(url.pathname);
  if (host === HOME_HOST) return fromFolder(res, "build", path, { pretty: true });
  if (host === new URL(WORKER.origin).host) return fromFolder(res, serving.worker, path);
  if (host === new URL(GITHUB.origin).host) {
    if (!path.startsWith(GITHUB.path)) return respond(res, 404, "text/plain", "not found");
    return fromFolder(res, serving.github, `/${path.slice(GITHUB.path.length)}`);
  }
  return respond(res, 404, "text/plain", "unknown host");
}

const dir = mkdtempSync(join(tmpdir(), "tf-"));
execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", join(dir, "k.pem"), "-out", join(dir, "c.pem"), "-days", "2", "-subj", "/CN=gleamcv.test"], { stdio: "ignore" });
const server = createServer({ key: readFileSync(join(dir, "k.pem")), cert: readFileSync(join(dir, "c.pem")) }, handler);
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const port = server.address().port;

const { chromium } = await import("playwright-core");
const hosts = [HOME_HOST, new URL(WORKER.origin).host, new URL(GITHUB.origin).host];
const browser = await chromium
  .launch({
    headless: true,
    ...(process.env.GLEAMCV_CHROME ? { executablePath: process.env.GLEAMCV_CHROME } : { channel: "chrome" }),
    args: [`--host-resolver-rules=${hosts.map((h) => `MAP ${h} 127.0.0.1:${port}`).join(",")}`, "--ignore-certificate-errors"],
  })
  .catch((error) => {
    console.error(`No browser: ${error.message.split("\n")[0]}`);
    process.exit(2);
  });

const person = (name) => ({ mode: "professional", info: { name, subtitle: "Product Manager", userdesc: "", email: "", contact: "", address: "", github: "", linkedin: "", portfolio: "", photourl: "" }, experience: [{ postname: "Analyst", company: "Acme", from: "2020", to: "2022", expdesc: "Did things." }], education: [], skills: ["SQL"], theme: {} });
const resume = (name) => JSON.stringify(person(name));
const store = (page, entries) =>
  page.evaluate((e) => {
    localStorage.setItem("resumes:index", JSON.stringify({ active: "main", items: e.map((_, i) => ({ id: i ? `r${i}` : "main", name: "" })) }));
    e.forEach((text, i) => localStorage.setItem(i ? `resume:v2:r${i}` : "resume:v2", text));
  }, entries);
const names = (page) =>
  page.evaluate(() => {
    const index = JSON.parse(localStorage.getItem("resumes:index") || "null");
    if (!index) return [];
    return index.items.map((i) => JSON.parse(localStorage.getItem(i.id === "main" ? "resume:v2" : `resume:v2:${i.id}`) || "{}").info?.name).sort();
  });

let failed = 0;
const check = (ok, what) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${what}`);
  if (!ok) failed++;
};

async function visitor({ scripts = true, referrer = true } = {}) {
  hideReferrer = !referrer;
  const context = await browser.newContext({ javaScriptEnabled: scripts, ignoreHTTPSErrors: true });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return { context, page, errors };
}

const at = (home, path = "") => `${home.origin}${home.path}${path}`;
const reaches = (page, pattern) => page.waitForURL(pattern, { timeout: 15000 }).then(() => true, () => false);

try {
  // The share link comes from the engine, so it is the same packing the editor reads.
  const { shareLinkFor } = await import(join(root, "engine/lib/share.js"));
  const example = JSON.parse(readFileSync(join(root, "engine/examples/professional.json"), "utf8"));
  const hash = new URL((await shareLinkFor(example)).url).hash;

  for (const home of OLD_HOMES.filter((h) => !process.env.ONLY || h.origin.includes(process.env.ONLY))) {
    const label = new URL(home.origin).host.split(".")[0];

    // 1. A visitor with saved resumes: they arrive, a copy stays with a way back.
    {
      const { context, page } = await visitor();
      await page.goto(at(home, "robots.txt")); // a page here that does not forward
      await store(page, [resume("Ada Lovelace"), resume("Grace Hopper")]);
      await page.goto(at(home));
      check(await reaches(page, `${HOME}/**`), `${label}: a visitor with resumes lands on the home address`);
      await page.waitForSelector("text=Ada Lovelace", { timeout: 15000 }).catch(() => {});
      check((await names(page)).join() === "Ada Lovelace,Grace Hopper", `${label}: both resumes arrived at home`);
      check(!page.url().includes("#move="), `${label}: the move is gone from the address`);
      check(await page.locator("text=from the old address").first().isVisible().catch(() => false), `${label}: the editor says the resumes came from the old address`);
      await page.goto(at(home));
      await page.waitForSelector("#choices:not([hidden])", { timeout: 10000 }).catch(() => {});
      check(await page.isVisible("#choices"), `${label}: a second visit offers the choices, not a silent forward`);
      check((await names(page)).length === 2, `${label}: nothing was deleted at the old address`);
      await page.click("#delete");
      check(await page.isVisible("#sure"), `${label}: deleting asks first`);
      await page.click("#keep");
      check((await names(page)).length === 2, `${label}: keeping leaves the old copy`);
      await page.click("#delete");
      await page.click("#really");
      check(await reaches(page, `${HOME}/**`), `${label}: deleting the old copy goes home`);
      await page.goto(at(home));
      check(await reaches(page, `${HOME}/**`), `${label}: after deleting, the old address just forwards`);
      await page.goto(at(home, "robots.txt"));
      check((await names(page)).length === 0, `${label}: the old copy is gone`);
      await context.close();
    }

    // 2. Nothing saved: pages keep their paths, and a missing page forwards too.
    {
      const { context, page } = await visitor();
      await page.goto(at(home, "welcome/privacy.html"));
      check((await reaches(page, `${HOME}/welcome/privacy`)) && (await page.textContent("h1")).includes("Privacy"), `${label}: an old privacy link opens the privacy page at home (Pages drops .html)`);
      await page.goto(at(home));
      check(await reaches(page, `${HOME}/welcome/`), `${label}: a first visit to the old root ends on the landing page`);
      await page.goto(at(home, "no/such/page"));
      check(await reaches(page, `${HOME}/**`), `${label}: an unknown old address still goes home`);
      await context.close();
    }

    // 3. A share link keeps working.
    {
      const { context, page } = await visitor();
      await page.goto(at(home) + hash);
      check(await reaches(page, `${HOME}/#r=*`), `${label}: a share link keeps its #r= at home`);
      check(await page.waitForSelector("text=Save as PDF", { timeout: 15000 }).then(() => true, () => false), `${label}: a share link opens the shared page at home`);
      // Even with resumes saved here, the link goes first and nothing is sent along.
      await context.close();
    }

    // 4. Scripts off: a link, no loop.
    {
      const { context, page } = await visitor({ scripts: false });
      await page.goto(at(home));
      check(page.url().startsWith(home.origin) && (await page.content()).includes(`${HOME}/`), `${label}: with scripts off the page stays and links to the new address`);
      await context.close();
    }

    // 5. A browser that hides the referrer is asked before anything is added.
    {
      const { context, page } = await visitor({ referrer: false });
      await page.goto(at(home, "robots.txt"));
      await store(page, [resume("Ada Lovelace")]);
      await page.goto(at(home));
      await reaches(page, `${HOME}/**`);
      check(await page.waitForSelector("text=from the old address?", { timeout: 15000 }).then(() => true, () => false), `${label}: with no referrer the editor asks before adding`);
      await context.close();
    }

    // 6. The installed offline copy of the old editor is replaced, not kept alive.
    {
      serving[home === GITHUB ? "github" : "worker"] = "build";
      const { context, page } = await visitor();
      await page.goto(at(home));
      // Give the worker time to install and claim the page.
      const registered = await page
        .waitForFunction(async () => Boolean((await navigator.serviceWorker.getRegistration())?.active) && (await caches.keys()).some((k) => k.startsWith("shortlist-")), null, { timeout: 20000 })
        .then(() => true, () => false);
      check(registered, `${label}: the old editor installs its offline copy (the set-up for this check)`);
      await page.waitForTimeout(1500);
      serving[home === GITHUB ? "github" : "worker"] = home === GITHUB ? "build-forward" : "build-forward-worker";
      await page.goto(at(home, "sw.js")).catch(() => {});
      await page.goto(at(home));
      // The browser fetches the new sw.js on this visit (and the old worker answers the page from its cache first).
      await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.update()).catch(() => {});
      const gone = await page
        .waitForFunction(async () => !(await navigator.serviceWorker.getRegistration()) && !(await caches.keys()).some((k) => k.startsWith("shortlist-")), null, { timeout: 15000 })
        .then(() => true, () => false);
      check(gone, `${label}: the old offline copy is emptied and its worker removed`);
      await page.goto(at(home));
      check(await reaches(page, `${HOME}/**`), `${label}: after that the old address forwards`);
      await context.close();
    }
  }

  // 7. Someone who moved once already: the same resumes at both old addresses, in either order.
  for (const order of [[GITHUB, WORKER], [WORKER, GITHUB]]) {
    const { context, page } = await visitor();
    // GitHub Pages had Ada and Grace; the first move carried them to the Worker address, where Linus was added.
    await page.goto(at(GITHUB, "robots.txt"));
    await store(page, [resume("Ada Lovelace"), resume("Grace Hopper")]);
    await page.goto(at(WORKER, "robots.txt"));
    await store(page, [resume("Ada Lovelace"), resume("Grace Hopper"), resume("Linus T")]);
    for (const home of order) {
      await page.goto(at(home));
      await reaches(page, `${HOME}/**`);
      await page.waitForSelector("text=Ada Lovelace", { timeout: 15000 }).catch(() => {});
    }
    const have = await names(page);
    check(have.join() === "Ada Lovelace,Grace Hopper,Linus T", `both old addresses in order ${order.map((h) => new URL(h.origin).host.split(".")[0]).join(" then ")}: three resumes at home, no doubles (${have.join(", ")})`);
    await context.close();
  }

  // 8. Home itself: a new visitor, and the pages Pages would serve.
  {
    const { context, page, errors } = await visitor();
    await page.goto(`${HOME}/`);
    check(await reaches(page, `${HOME}/welcome/`), "a new visitor at home sees the landing page");
    const missing = await page.goto(`${HOME}/no-such-page`);
    check(missing.status() === 404 && !(await page.content()).includes('id="root"'), "an unknown address at home is a real 404, not the editor");
    check(errors.length === 0, "no script errors on the way");
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
  rmSync(dir, { recursive: true, force: true });
}
console.log(failed ? `${failed} failed` : "all passed");
process.exit(failed ? 1 : 0);
