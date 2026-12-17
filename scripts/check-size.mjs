#!/usr/bin/env node
// First-load weight of the editor and the landing page, from the built site.
//   npm run build && npm run check:size            compare with scripts/size-limits.json
//   node scripts/check-size.mjs --measure          print the numbers only
//   node scripts/check-size.mjs --dir <folder> --loose   measure another build (for example an older one, whose headings differ)
//   node scripts/check-size.mjs --write            write the limits: measured plus 5%
// A real Chrome loads each page from a local server on a first visit (no service worker, no cache)
// and every script, style sheet and font it asks for is counted, gzipped at level 9, so the number
// does not depend on the server's own compression. A request to anything but the local server fails
// the check. A limit is only ever raised on purpose: change size-limits.json in a commit that says why.
import { createServer } from "node:http";
import { readFileSync, writeFileSync, existsSync, statSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const LIMITS_FILE = join(root, "scripts/size-limits.json");
// start: the editor's first visit (the Start screen); editor: a visit with a saved resume, which opens the
// editor itself and draws the page; landing: the landing page.
// `ready` is a heading the page shows when its own scripts have run, so the count never stops early.
export const PAGES = {
  start: { path: "/", ready: "What is this resume for?" },
  editor: { path: "/", ready: "Where have you made a difference?" },
  landing: { path: "/welcome/", ready: /.+/ },
};
const SAVED_RESUME = JSON.parse(readFileSync(join(root, "engine/examples/professional.json"), "utf8")).resume;
export const KINDS = ["script", "style", "font"];
const MARGIN = 1.05;
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon", ".webp": "image/webp", ".woff2": "font/woff2", ".woff": "font/woff", ".jpg": "image/jpeg", ".txt": "text/plain", ".xml": "application/xml" };

export const gzipBytes = (body) => gzipSync(body, { level: 9 }).length;

// What went over, as plain sentences. `measured` and `limits` are { page: { script, style, font } }.
export function overLimits(measured, limits) {
  const problems = [];
  for (const page of Object.keys(PAGES)) {
    for (const kind of KINDS) {
      const have = measured[page]?.[kind];
      const allowed = limits[page]?.[kind];
      if (allowed === undefined) problems.push(`No limit for the ${page}'s ${kind} bytes in scripts/size-limits.json.`);
      else if (have > allowed) problems.push(`The ${page}'s first-load ${kind} is ${have} bytes gzipped, over its limit of ${allowed} (${have - allowed} more). Make it smaller, or explain in a commit why the limit moves.`);
    }
  }
  return problems;
}

export const limitsFrom = (measured) => Object.fromEntries(Object.entries(measured).map(([page, sizes]) => [page, Object.fromEntries(KINDS.map((kind) => [kind, Math.ceil(sizes[kind] * MARGIN)]))]));

function serve(dir) {
  const server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
    let file = join(dir, path);
    if (!file.startsWith(dir)) return res.writeHead(403).end();
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
    if (!existsSync(file)) return res.writeHead(404).end("missing");
    res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" }).end(readFileSync(file));
  });
  return new Promise((done) => server.listen(0, "127.0.0.1", () => done({ server, port: server.address().port })));
}

// { editor: { script, style, font, files: [...] }, landing: ... }
export async function measure(dir, { loose = false } = {}) {
  const { launchBrowser } = await import("../engine/lib/browser.js");
  const { server, port } = await serve(dir);
  const origin = `http://127.0.0.1:${port}`;
  const browser = await launchBrowser();
  const out = {};
  const outside = [];
  try {
    for (const [name, { path, ready }] of Object.entries(PAGES)) {
      // A new context each time: nothing cached, and no service worker may answer.
      const context = await browser.newContext({ serviceWorkers: "block", viewport: { width: 1440, height: 900 } });
      if (name === "editor") await context.addInitScript((resume) => localStorage.setItem("resume:v2", JSON.stringify(resume)), SAVED_RESUME);
      const page = await context.newPage();
      const kinds = { script: "script", stylesheet: "style", font: "font" };
      const files = new Map();
      const bodies = [];
      await page.route("**/*", (route) => {
        const url = route.request().url();
        if (url.startsWith(origin) || url.startsWith("data:") || url.startsWith("blob:")) return route.continue();
        outside.push(url);
        return route.abort();
      });
      page.on("response", (response) => {
        const kind = kinds[response.request().resourceType()];
        if (kind && response.url().startsWith(origin)) bodies.push(response.body().then((body) => files.set(response.url().slice(origin.length), { kind, bytes: gzipBytes(body) })));
      });
      await page.goto(origin + path, { waitUntil: "load" });
      // --loose is for an older build, whose headings differ: wait for the network to go quiet instead.
      if (!loose) await page.getByRole("heading", { name: ready, level: 1 }).first().waitFor();
      await page.evaluate(() => document.fonts.ready);
      await page.waitForLoadState("networkidle");
      await Promise.all(bodies);
      out[name] = { files: [...files].map(([url, f]) => ({ url, ...f })).sort((a, b) => b.bytes - a.bytes) };
      for (const kind of KINDS) out[name][kind] = out[name].files.filter((f) => f.kind === kind).reduce((sum, f) => sum + f.bytes, 0);
      await context.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  if (outside.length) throw new Error(`The built site asked for something outside itself: ${[...new Set(outside)].join(", ")}`);
  return out;
}

const table = (measured, limits) =>
  Object.keys(PAGES)
    .flatMap((page) => KINDS.map((kind) => `${page.padEnd(8)} ${kind.padEnd(7)} ${String(measured[page][kind]).padStart(9)} bytes (${measured[page].files.filter((f) => f.kind === kind).length} files)${limits?.[page]?.[kind] ? `  limit ${limits[page][kind]}` : ""}`))
    .join("\n");

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const at = (flag) => args[args.indexOf(flag) + 1];
  const dir = resolve(args.includes("--dir") ? at("--dir") : join(root, "build"));
  try {
    if (!existsSync(join(dir, "index.html"))) throw new Error(`${dir}/index.html is missing: run npm run build first.`);
    const measured = await measure(dir, { loose: args.includes("--loose") });
    if (args.includes("--measure")) {
      console.log(table(measured));
      if (args.includes("--files")) for (const [page, m] of Object.entries(measured)) for (const f of m.files) console.log(`${page} ${f.kind} ${f.bytes} ${f.url}`);
    } else if (args.includes("--write")) {
      writeFileSync(LIMITS_FILE, `${JSON.stringify(limitsFrom(measured), null, 2)}\n`);
      console.log(`Wrote ${LIMITS_FILE}\n${table(measured, limitsFrom(measured))}`);
    } else {
      const limits = JSON.parse(readFileSync(LIMITS_FILE, "utf8"));
      console.log(table(measured, limits));
      const problems = overLimits(measured, limits);
      for (const p of problems) console.error(`::error::${p}`);
      if (problems.length) process.exit(1);
      console.log("ok - first load is within its limits");
    }
  } catch (error) {
    console.error(error.message);
    process.exit(2);
  }
}
