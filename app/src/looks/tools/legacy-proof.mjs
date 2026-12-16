// The legacy proof: the older templates must print exactly as they did.
//
//   npm run build                                  builds the app to build/
//   node app/src/looks/tools/legacy-proof.mjs --before <built app> --after build --out <folder>
//
// <built app> is `vite build` of the commit before the change. Both builds print the same
// resumes: every older template with two people on A4, the four audience modes with "auto", the
// twelve layouts on Letter, and three hard cases. Each pair of PDFs is compared by its text and
// by its page pictures (pixel by pixel). Exit code 1 when any pair differs. Add --quick for a few.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { launchBrowser } from "../../../../engine/lib/browser.js";
import { openHarness } from "./server.mjs";
import { parseArgs } from "./args.mjs";
import { pageCount, pixels, rawText } from "./pdf.mjs";

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".woff": "font/woff", ".png": "image/png", ".ico": "image/x-icon" };

function serve(dir) {
  const server = createServer(async (req, res) => {
    try {
      const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname));
      const file = join(dir, path.endsWith("/") ? `${path}index.html` : path);
      if (!file.startsWith(dir)) throw new Error("outside");
      const body = await readFile(file);
      res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" }).end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve({ server, url: `http://127.0.0.1:${server.address().port}/` })));
}

async function print(context, url, resume) {
  const page = await context.newPage();
  try {
    await page.addInitScript(([k, v]) => localStorage.setItem(k, v), ["resume:v2", JSON.stringify(resume)]);
    await page.goto(url);
    await page.waitForSelector(".page-count");
    await page.evaluate(() => document.fonts.ready);
    let last = null;
    let stable = 0;
    for (let i = 0; i < 60 && stable < 4; i++) {
      await page.waitForTimeout(100);
      const now = await page.locator(".page-count").first().textContent();
      stable = now === last ? stable + 1 : 0;
      last = now;
    }
    await page.evaluate(() => (document.title = "Resume"));
    await page.emulateMedia({ media: "print" });
    return await page.pdf({ preferCSSPageSize: true, printBackground: true });
  } finally {
    await page.close();
  }
}

// The share of pixels that differ (a pixel counts when any channel differs by more than 8), page by page.
function pictureDifference(a, b) {
  if (a.length !== b.length) return { pages: `${a.length} v ${b.length}`, worst: 1 };
  let worst = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i].width !== b[i].width || a[i].height !== b[i].height) return { pages: "size", worst: 1 };
    let diff = 0;
    for (let p = 0; p < a[i].data.length; p += 3) {
      if (Math.abs(a[i].data[p] - b[i].data[p]) > 8 || Math.abs(a[i].data[p + 1] - b[i].data[p + 1]) > 8 || Math.abs(a[i].data[p + 2] - b[i].data[p + 2]) > 8) diff++;
    }
    worst = Math.max(worst, diff / (a[i].width * a[i].height));
  }
  return { pages: "same", worst };
}

export async function legacyProof(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  if (!args.before || !args.after || !args.out) throw new Error("Usage: legacy-proof.mjs --before <built app> --after <built app> --out <folder> [--quick]");
  const dirs = { before: String(args.before).replace(/\/$/, ""), after: String(args.after).replace(/\/$/, "") };
  for (const d of Object.values(dirs)) if (!existsSync(join(d, "index.html"))) throw new Error(`No built app in ${d}`);

  // The resumes come from the app's own model, drawn once through the template tools' page.
  const harness = await openHarness();
  const scenarios = [];
  try {
    const ids = await harness.tool("legacyIds");
    const layouts = await harness.tool("layoutIds");
    const person = (id) => harness.tool("person", id);
    const mk = (name, resume, template, paper) => scenarios.push({ name, resume: { ...resume, theme: { ...resume.theme, template, paper } } });
    const subset = args.quick ? ids.filter((_, i) => i % 9 === 0) : ids;
    for (const id of subset) for (const who of ["pm", "nurse"]) mk(`${id}.${who}.a4`, await person(who), id, "a4");
    for (const who of ["student", "pm", "nurse", "developer"]) mk(`auto.${who}.a4`, await person(who), "auto", "a4");
    for (const id of args.quick ? layouts.slice(0, 3) : layouts) for (const who of ["student", "pm", "nurse", "developer"]) mk(`${id}.${who}.letter`, await person(who), id, "letter");
    for (const id of args.quick ? layouts.slice(0, 3) : layouts) {
      for (const c of ["photo", "custom-section", "arabic"]) mk(`${id}.${c}.a4`, await harness.tool("caseResume", c, "pm"), id, "a4");
    }
  } finally {
    await harness.close();
  }

  const servers = { before: await serve(dirs.before), after: await serve(dirs.after) };
  const browser = await launchBrowser();
  const out = String(args.out);
  await Promise.all(["before", "after"].map((k) => mkdir(join(out, k), { recursive: true })));
  const results = [];
  try {
    const contexts = {
      before: await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: "block" }),
      after: await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: "block" }),
    };
    let n = 0;
    for (const sc of scenarios) {
      const pdfs = {};
      for (const k of ["before", "after"]) {
        const file = join(out, k, `${sc.name}.pdf`);
        if (args.reuse === k && existsSync(file)) pdfs[k] = await readFile(file);
        else {
          pdfs[k] = await print(contexts[k], servers[k].url, sc.resume);
          await writeFile(file, pdfs[k]);
        }
      }
      const [pb, pa, tb, ta, xb, xa] = await Promise.all([pageCount(pdfs.before), pageCount(pdfs.after), rawText(pdfs.before), rawText(pdfs.after), pixels(pdfs.before), pixels(pdfs.after)]);
      const sameText = tb.join("\f") === ta.join("\f");
      const pic = pictureDifference(xb, xa);
      results.push({ name: sc.name, pagesBefore: pb, pagesAfter: pa, sameText, sameColour: pic.worst === 0, worst: pic.worst });
      if (++n % 20 === 0 || n === scenarios.length) console.log(`${n}/${scenarios.length} printed and compared`);
    }
  } finally {
    await browser.close();
    servers.before.server.close();
    servers.after.server.close();
  }
  const same = results.filter((r) => r.pagesBefore === r.pagesAfter && r.sameText && r.sameColour);
  const differ = results.filter((r) => !same.includes(r));
  console.log(`\n${same.length} of ${results.length} print the same: same page count, same text, same picture.`);
  for (const r of differ) {
    console.log(`  ${r.name}: pages ${r.pagesBefore} to ${r.pagesAfter}, text ${r.sameText ? "same" : "differs"}, picture ${(r.worst * 100).toFixed(2)}% of pixels differ`);
  }
  await writeFile(join(out, "report.json"), JSON.stringify(results, null, 2));
  return differ;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  legacyProof()
    .then((differ) => process.exit(differ.length ? 1 : 0))
    .catch((e) => {
      console.error(e.stack ?? e.message);
      process.exit(2);
    });
}
