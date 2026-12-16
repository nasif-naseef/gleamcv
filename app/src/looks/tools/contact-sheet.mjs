// The contact sheet: every template (or the ones you name) as pictures of page
// one, drawn with four people's resumes (a student, a product manager, a nurse
// with a long career, a developer), and every page of the long one.
//
//   npm run looks:sheet -- --out ~/looks-out                     all templates
//   npm run looks:sheet -- --ids quiet,band --out ~/looks-out    some
//   npm run looks:sheet -- --tier safe --paper letter            a tier, on Letter
//   npm run looks:sheet -- --part head=band --out ~/looks-out    one part, drawn on a plain page
//   npm run looks:sheet -- --part head=all                       every head
//   options: --people student,pm,nurse,developer   --dpi 50   --pair 2 (font and colour pair 1 to 3)
//
// Writes <out>/<id>.png (one row per template) and <out>/overview.png (every
// template, one person), prints each path as it goes.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { openHarness } from "./server.mjs";
import { pictures } from "./pdf.mjs";
import { parseArgs } from "./args.mjs";
import { lookTheme } from "./style.mjs";

const labelled = (title, imgs) =>
  `<section><h2>${title}</h2><div class="row">${imgs.map(([label, src]) => `<figure><img src="${src}"><figcaption>${label}</figcaption></figure>`).join("")}</div></section>`;
const CSS = `body{margin:0;padding:18px;background:#e9ebee;font:13px/1.3 system-ui,sans-serif;color:#222}h2{margin:14px 0 6px;font-size:15px}.row{display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap}figure{margin:0}img{display:block;box-shadow:0 1px 5px #0004;background:#fff}figcaption{margin-top:3px;color:#555}`;

async function shot(harness, html, path) {
  const page = await harness.page.context().newPage();
  await page.setViewportSize({ width: 1000, height: 100 });
  await page.setContent(`<style>${CSS}</style>${html}`);
  await page.waitForLoadState("load");
  await page.screenshot({ path, fullPage: true });
  await page.close();
}

const dataUrl = async (file) => `data:image/png;base64,${(await readFile(file)).toString("base64")}`;

export async function contactSheet(argv = process.argv.slice(2), harness) {
  const args = parseArgs(argv);
  const out = resolve(String(args.out ?? join(tmpdir(), "shortlist-looks")).replace(/^~/, homedir()));
  const paper = args.paper === "letter" ? "letter" : "a4";
  const dpi = Number(args.dpi ?? 50);
  // --pair 2 draws the second font pair and the second colour pair (the pairs are numbered together).
  const pair = Math.max(0, Math.min(2, Number(args.pair ?? 1) - 1));
  await mkdir(out, { recursive: true });
  const own = !harness;
  harness ??= await openHarness();
  try {
    const people = args.people ? String(args.people).split(",") : await harness.tool("people");
    const items = args.part ? (await Promise.all([].concat(args.part).map((p) => harness.tool("parts", p)))).flat() : await harness.tool("select", args);
    const overview = [];
    let n = 0;
    for (const spec of items) {
      const look = args.part ? await harness.define(spec) : spec;
      const row = [];
      for (const person of people) {
        const resume = await harness.tool("person", person);
        resume.theme = lookTheme(resume.theme, look, pair);
        const { pages } = await harness.draw(resume, { paper });
        const pdf = await harness.pdf();
        const dir = join(out, "pages", look.id);
        await mkdir(dir, { recursive: true });
        const files = await pictures(pdf, dir, { dpi, prefix: person });
        const shown = person === "nurse" ? files : files.slice(0, 1);
        for (const [i, f] of shown.entries()) row.push([`${person}${shown.length > 1 ? ` p${i + 1} of ${pages}` : pages > 1 ? ` (${pages} pages)` : ""}`, await dataUrl(f)]);
        if (person === (people.includes("pm") ? "pm" : people[0])) overview.push([look.name, await dataUrl(files[0])]);
      }
      await shot(harness, labelled(`${look.name} (${look.tier}), ${paper}`, row), join(out, `${look.id}.png`));
      console.log(`[${++n}/${items.length}] ${join(out, `${look.id}.png`)}`);
    }
    if (overview.length > 1) {
      await shot(harness, `<div class="row">${overview.map(([l, s]) => `<figure><img src="${s}" width="270"><figcaption>${l}</figcaption></figure>`).join("")}</div>`, join(out, "overview.png"));
      console.log(`overview: ${join(out, "overview.png")}`);
    }
    if (harness.errors.length) console.log(`The page reported ${harness.errors.length} error(s), first: ${harness.errors[0]}`);
    return out;
  } finally {
    if (own) await harness.close();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  contactSheet().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
