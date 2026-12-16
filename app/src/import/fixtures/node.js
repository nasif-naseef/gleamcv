// pdf.js for the tests: Node's build, with the one browser class it wants for drawing stubbed
// (text reading never draws).
export async function loadNodePdfjs() {
  globalThis.DOMMatrix ??= class DOMMatrix {};
  globalThis.Path2D ??= class Path2D {};
  globalThis.ImageData ??= class ImageData {};
  return import("pdfjs-dist/legacy/build/pdf.mjs");
}
export const nodePdf = { pdf: { load: loadNodePdfjs } };
