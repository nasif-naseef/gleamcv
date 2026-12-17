// The printed pages as pictures, for the MCP App that shows them inside a chat.
// The PDF comes from `render`, the same print path as `render_pdf`, so the
// pictures are the PDF itself, never a second layout. pdf.js draws each page;
// it needs @napi-rs/canvas (an optional dependency of pdfjs-dist). Without it,
// the preview has no pictures but still has the page count.
import { createRequire } from "node:module";
import { render } from "./render.js";

// Looked up from pdfjs-dist, as pdf.js does: npm may install it inside that package.
const fromPdfjs = createRequire(createRequire(import.meta.url).resolve("pdfjs-dist/legacy/build/pdf.mjs"));

const SCALE = 1.5; // 72 dpi × 1.5: readable in a chat, about 150–300 KB a page

// PNG data URLs, one per page, or [] when no canvas is available.
export async function pdfImages(pdf, { scale = SCALE } = {}) {
  try {
    fromPdfjs("@napi-rs/canvas");
  } catch {
    return [];
  }
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const doc = await getDocument({ data: new Uint8Array(pdf), disableFontFace: true, verbosity: 0 }).promise;
  try {
    const images = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const viewport = page.getViewport({ scale });
      // pdf.js's own canvas factory, so its drawing types (Path2D) match the canvas.
      const { canvas: target, context } = doc.canvasFactory.create(Math.ceil(viewport.width), Math.ceil(viewport.height));
      context.fillStyle = "#fff";
      context.fillRect(0, 0, target.width, target.height);
      await page.render({ canvasContext: context, canvas: target, viewport }).promise;
      images.push(`data:image/png;base64,${(await target.encode("png")).toString("base64")}`);
    }
    return images;
  } finally {
    await doc.loadingTask.destroy();
  }
}

// Renders the resume (or letter) and returns its page count and page pictures.
export async function preview(resume, { doc = "resume" } = {}) {
  const result = await render(resume, { doc });
  return { pages: result.pages, previewPages: result.previewPages, match: result.match, images: await pdfImages(result.pdf) };
}
