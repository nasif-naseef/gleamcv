import { LIMITS } from "./limits.js";
import { problems } from "./errors.js";
import { pdfLines } from "./layout.js";

// pdf.js is loaded the first time a PDF is read, with its worker from our own
// address (the site's policy allows only 'self'). Nothing is fetched from anywhere else.
export async function loadPdfjs() {
  const [lib, worker] = await Promise.all([import("pdfjs-dist/build/pdf.min.mjs"), import("pdfjs-dist/build/pdf.worker.min.mjs?url")]);
  lib.GlobalWorkerOptions.workerSrc = worker.default;
  return lib;
}

const SAFE_LINK = /^(?:https?:\/\/|mailto:)/i;

function pdfProblem(error) {
  const name = error?.name ?? "";
  if (name === "PasswordException") return problems.password();
  if (name === "InvalidPDFException" || name === "MissingPDFException" || name === "FormatError" || name === "UnexpectedResponseException") return problems.damaged("PDF");
  if (name === "ImportError") return error;
  return problems.damaged("PDF");
}

// Some PDFs hand over Arabic as shaped letters in screen order (right to left, drawn left to right) and
// Chinese or Japanese characters as their "radical" look-alikes. Put them back to ordinary text; a number
// or a Latin word inside keeps its own direction.
const SHAPED = /[\uFB50-\uFDFF\uFE70-\uFEFF]/;
export function logicalText(str) {
  if (!SHAPED.test(str) && !/[\u2E80-\u2FDF]/.test(str)) return str;
  let out = str.replace(/[\uFB50-\uFDFF\uFE70-\uFEFF\u2E80-\u2FDF]/gu, (c) => c.normalize("NFKC"));
  if (SHAPED.test(str)) {
    const runs = out.split(/([A-Za-z0-9][A-Za-z0-9 .,:/@+-]*[A-Za-z0-9]|[A-Za-z0-9])/);
    out = runs.map((r, i) => (i % 2 ? r : [...r].reverse().join(""))).reverse().join("");
  }
  return out;
}

// Text with positions out of a PDF, then lines. `load` is for tests (Node's build of pdf.js).
export async function readPdf(bytes, { load = loadPdfjs, now = () => Date.now() } = {}) {
  const started = now();
  const lib = await load();
  const task = lib.getDocument({
    data: bytes,
    isEvalSupported: false, // nothing in the file is ever run
    enableXfa: false,
    disableFontFace: true,
    useSystemFonts: false,
    stopAtErrors: false,
    verbosity: 0,
  });
  const timeout = new Promise((_, reject) => {
    task.__timer = setTimeout(() => reject(problems.slow()), LIMITS.readMs);
  });
  const work = (async () => {
    const doc = await task.promise;
    if (doc.numPages > LIMITS.pages) throw problems.tooManyPages(doc.numPages, LIMITS.pages);
    const pages = [];
    const links = [];
    let chars = 0;
    for (let n = 1; n <= doc.numPages; n++) {
      if (now() - started > LIMITS.readMs) throw problems.slow();
      const page = await doc.getPage(n);
      const [x0, y0, x1, y1] = page.view;
      const content = await page.getTextContent();
      if (content.items.length > LIMITS.itemsPerPage) throw problems.tooComplex();
      const items = [];
      for (const item of content.items) {
        if (typeof item.str !== "string" || !item.str.trim()) continue;
        chars += item.str.length;
        if (chars > LIMITS.chars) throw problems.tooComplex();
        const [a, b, , , e, f] = item.transform;
        items.push({ str: logicalText(item.str), x: e - x0, y: y1 - f, w: item.width, h: item.height || Math.hypot(a, b) });
      }
      pages.push({ width: x1 - x0, items });
      try {
        for (const note of await page.getAnnotations()) if (note.url && SAFE_LINK.test(note.url) && links.length < 100) links.push(note.url);
      } catch {
        // links are a bonus
      }
      page.cleanup();
    }
    const lines = pdfLines(pages);
    if (!lines.length) throw problems.scan();
    if (lines.length > LIMITS.lines) throw problems.tooComplex();
    // The task is destroyed below, which also closes the document (pdf.js 6 has no doc.destroy).
    return { kind: "pdf", pages: pages.length, lines, links };
  })();
  try {
    return await Promise.race([work, timeout]);
  } catch (error) {
    throw pdfProblem(error);
  } finally {
    clearTimeout(task.__timer);
    task.destroy?.().catch?.(() => {});
  }
}
