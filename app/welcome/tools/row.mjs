// Photographs the templates for the landing page's moving row, and writes the
// row into app/welcome/index.html between its row:start and row:end comments.
//
//   npm run landing:row                           the default list (LIST below)
//   npm run landing:row -- --ids quiet,band,route  your own list, in this order
//   npm run landing:row -- --tier safe --limit 12  or the first 12 of a tier
//
// Each template is drawn with the sample person (the product manager), in one
// blue (BASE), printed to PDF by the same harness the other template tools use,
// turned into a small WebP and saved as app/welcome/templates/<id>.webp. The
// page turns that blue into the visitor's colour (page.js), so every picture
// is drawn in the same blue. Pictures of templates that are no longer listed
// are deleted. Needs Chrome or Chromium (SHORTLIST_CHROME=/path) and poppler.
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { openHarness } from "../../src/looks/tools/server.mjs";
import { pictures } from "../../src/looks/tools/pdf.mjs";
import { parseArgs } from "../../src/looks/tools/args.mjs";
import { lookTheme } from "../../src/looks/tools/style.mjs";

// The six templates that exist today. After the join, change this list or pass --ids.
export const LIST = ["quiet", "masthead", "margin", "band", "route", "headline"];
export const BASE = "#1f5fa8";
const HERE = fileURLToPath(new URL("..", import.meta.url));
const PAGE = join(HERE, "index.html");
const OUT = join(HERE, "templates");
const DPI = 46; // A4 at 46 dpi is 380 pixels wide: sharp at the row's 190 to 230 pixel pictures on most screens

const TIER = { safe: "Calm", middle: "Clear idea", daring: "Bold" };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export const rowHtml = (looks) =>
  looks
    .map(
      (l) =>
        `      <figure><img src="./templates/${l.id}.webp" width="380" height="538" loading="lazy" decoding="async" alt="The ${esc(l.name)} template, drawn with a sample resume"><figcaption>${esc(l.name)}<small>${esc(TIER[l.tier] ?? "Classic")}</small></figcaption></figure>`
    )
    .join("\n");

export const putRow = (html, row) => html.replace(/(<!-- row:start -->)[\s\S]*?(<!-- row:end -->)/, `$1\n${row}\n    $2`).replace(/(<div class="row" id="row"[^>]*?)( data-base="[^"]*")?>/, `$1 data-base="${BASE}">`);

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const harness = await openHarness();
  try {
    let looks = await harness.tool("select", args.ids || args.tier ? args : { ids: LIST.join(",") });
    if (args.limit) looks = looks.slice(0, Number(args.limit));
    await mkdir(OUT, { recursive: true });
    const work = await (await import("node:fs/promises")).mkdtemp(join(tmpdir(), "landing-row-"));
    const shot = await harness.page.context().newPage();
    for (const look of looks) {
      const resume = await harness.tool("person", "pm");
      resume.theme = lookTheme(resume.theme, look, 0);
      resume.theme.styles[look.id] = { ...resume.theme.styles[look.id], primary: BASE, secondary: BASE };
      await harness.draw(resume, { paper: "a4" });
      const [png] = await pictures(await harness.pdf(), join(work), { dpi: DPI, prefix: look.id, pages: 1 });
      const b64 = (await readFile(png)).toString("base64");
      const webp = await shot.evaluate(async (src) => {
        const img = new Image();
        img.src = src;
        await img.decode();
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        canvas.getContext("2d").drawImage(img, 0, 0);
        const blob = await new Promise((done) => canvas.toBlob(done, "image/webp", 0.72));
        return Array.from(new Uint8Array(await blob.arrayBuffer()));
      }, `data:image/png;base64,${b64}`);
      await writeFile(join(OUT, `${look.id}.webp`), Buffer.from(webp));
      console.log(`${look.id}: ${webp.length} bytes`);
    }
    for (const file of await readdir(OUT)) if (file.endsWith(".webp") && !looks.some((l) => `${l.id}.webp` === file)) await rm(join(OUT, file));
    await writeFile(PAGE, putRow(await readFile(PAGE, "utf8"), rowHtml(looks)));
    await rm(work, { recursive: true, force: true });
    console.log(`Row written: ${looks.length} templates in ${resolve(PAGE)}`);
  } finally {
    await harness.close();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
