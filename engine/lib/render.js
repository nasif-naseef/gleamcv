// Rendering through the real web app, so the PDF is exactly what the editor
// previews: the resume is loaded into a fresh browser profile, the app lays it
// out (fonts, pagination), and the browser prints it with the app's own print
// stylesheet. Nothing is reimplemented here.
import { writeFile } from "node:fs/promises";
import { checkOut } from "./out.js";
import { launchBrowser } from "./browser.js";
import { serveApp } from "./server.js";
import { countPdfPages, pdfPageSize } from "./text.js";
import { attachSource } from "./source.js";
import { extractText } from "./text.js";
import { missingFontNote, scriptsIn, allText, pdfLanguage } from "./scripts.js";
import { PAGE_OPTIONS, isLetterEmpty } from "../dist/model.js";

// Thrown for problems the user can act on (no letter, a broken app build).
export class RenderError extends Error {}

const STORAGE_KEY = "resume:v2"; // the app's first resume (app/src/resume/model.js)
const VIEWPORT = { width: 1440, height: 900 }; // desktop layout: editor and preview side by side

// The resume on `paper` ("a4" or "letter") when one is given, else on its own.
export function onPaper(resume, paper) {
  if (paper === undefined) return resume;
  if (!PAGE_OPTIONS.paper.includes(paper)) throw new RenderError(`Unknown paper "${paper}": use ${PAGE_OPTIONS.paper.join(" or ")}.`);
  return { ...resume, theme: { ...resume.theme, paper } };
}
const paperOf = (resume) => (PAGE_OPTIONS.paper.includes(resume.theme?.paper) ? resume.theme.paper : PAGE_OPTIONS.paper[0]);

// Opens the app with `resume` loaded and waits until the preview has settled.
async function withLoadedApp(resume, { doc = "resume" } = {}, fn) {
  if (doc === "letter" && isLetterEmpty(resume)) throw new RenderError("This resume has no cover letter to render.");
  const server = await serveApp();
  const browser = await launchBrowser();
  try {
    const context = await browser.newContext({ viewport: VIEWPORT });
    await context.addInitScript(
      ([key, value]) => {
        localStorage.setItem(key, value);
      },
      [STORAGE_KEY, JSON.stringify(resume)]
    );
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    // A missing font or stylesheet would silently change the layout: fail instead.
    // /api/ is the hosted editor's optional server (live sessions), which this
    // local copy doesn't have: the app asks, gets a 404 and goes on without it.
    page.on("response", (response) => {
      const { pathname } = new URL(response.url());
      if (response.status() >= 400 && !pathname.startsWith("/api/")) errors.push(`${response.status()} for ${pathname}`);
    });
    page.on("requestfailed", (request) => errors.push(`couldn't load ${new URL(request.url()).pathname}`));
    await page.goto(server.url);
    await page.waitForSelector(".page-count");
    if (doc === "letter") {
      // The letter is the editor's "letter" screen. Opening it is what the browser's Back button does
      // (a history entry the app keeps under "shortlist"; app/src/ui/nav.js reads it on popstate), so
      // the engine needs no button to click. ui/write/letter.test.jsx guards this shape.
      await page.evaluate(() => {
        window.history.pushState({ ...window.history.state, shortlist: { view: "letter", params: {} } }, "", window.location.href);
        window.dispatchEvent(new PopStateEvent("popstate", { state: window.history.state }));
      });
      await page.waitForSelector(".stage .resume.letter");
    }
    await settle(page);
    if (errors.length) throw new RenderError(`The app failed while rendering: ${errors[0]}`);
    return await fn(page);
  } finally {
    await browser.close();
    await server.close();
  }
}

// Fonts load and the page count is measured asynchronously; wait until the
// count has stayed the same for a few frames.
async function settle(page) {
  await page.evaluate(() => document.fonts.ready);
  let last = null;
  let stable = 0;
  for (let i = 0; i < 40 && stable < 3; i++) {
    await page.waitForTimeout(100);
    const now = await page.locator(".page-count").first().textContent();
    // A font still loading, or a measure still to come (Paper.jsx marks it), can change the count.
    const busy = await page.evaluate(() => document.fonts.status !== "loaded" || Boolean(document.querySelector("[data-measuring]")));
    stable = now === last && !busy ? stable + 1 : 0;
    last = now;
  }
}

const previewPages = async (page) => Number.parseInt(await page.locator(".page-count").first().textContent(), 10);

// Page count as the editor's preview shows it, without writing a PDF.
// `paper` ("a4" or "letter") overrides the resume's own.
export async function pages(resume, { paper, ...options } = {}) {
  resume = onPaper(resume, paper);
  return withLoadedApp(resume, options, async (page) => ({ pages: await previewPages(page), paper: paperOf(resume) }));
}

// Prints the PDF. Returns the preview's count and the PDF's real count, which
// must agree; `match: false` means the preview and the printout disagree.
// The resume's backup file rides along as a PDF attachment (`source: false`
// leaves it out), so the PDF opens again as an editable resume; `name` is the
// name it gets when opened. It holds only what that PDF shows: no hidden section,
// no cover letter inside a resume (or resume inside a letter), no hidden photo.
// `paper` ("a4" or "letter") overrides the resume's own; pageSize is the PDF's, in points.
// By default the PDF is tagged (headings, lists and links are marked, which screen
// readers use) and carries the page language; `tagged: false` leaves both out.
export async function render(resume, { out, doc = "resume", paper, source = true, name = "", tagged = true } = {}) {
  if (out) checkOut(out, ".pdf", "The PDF");
  resume = onPaper(resume, paper);
  return withLoadedApp(resume, { doc }, async (page) => {
    const preview = await previewPages(page);
    await page.emulateMedia({ media: "print" });
    // The PDF's title is the page's title: the same one the editor gives its own
    // prints ("Jane Doe", "Jane Doe – cover letter"), not "GleamCV".
    const person = resume.info.name.trim();
    await page.evaluate((t) => (document.title = t), doc === "letter" ? `${person || "Cover"} – cover letter` : person || "Resume");
    // The PDF's language is the page's language, not the app's own (English); for Chinese, Japanese, Korean, Hindi and Thai text, which the page languages don't list, it is read from the text.
    if (tagged) await page.evaluate((lang) => document.documentElement.setAttribute("lang", lang), pdfLanguage(resume));
    const printedPdf = await page.pdf({ preferCSSPageSize: true, printBackground: true, tagged });
    const pdf = source ? await attachSource(printedPdf, resume, { name, doc }) : printedPdf;
    if (out) await writeFile(out, pdf);
    const printed = await countPdfPages(pdf);
    const pageSize = await pdfPageSize(pdf);
    // A letter with no font prints as an empty box and reads back as an empty glyph.
    const warnings = [];
    if (scriptsIn(allText(resume)).length && (await extractText(pdf)).pages.join("").includes("\u0000")) warnings.push(missingFontNote(resume));
    const result = { out, pages: printed, previewPages: preview, match: preview === printed, paper: paperOf(resume), pageSize, bytes: pdf.length, source: Boolean(source), tagged: Boolean(tagged), ...(warnings.length ? { warnings } : {}) };
    // The PDF itself, for callers that check it further (ats-check); not for printing as JSON.
    Object.defineProperty(result, "pdf", { value: pdf, enumerable: false });
    return result;
  });
}
