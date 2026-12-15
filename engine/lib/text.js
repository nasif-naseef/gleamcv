// Text out of a PDF, the way an applicant tracking system's parser would see
// it: reading order, one string per page. Uses pdf.js, no native tools.
import { readFile } from "node:fs/promises";
import { getDocument, OPS } from "pdfjs-dist/legacy/build/pdf.mjs";

async function open(source) {
  const data = typeof source === "string" ? await readFile(source) : source;
  return getDocument({ data: new Uint8Array(data), useSystemFonts: false, disableFontFace: true, verbosity: 0 }).promise;
}

export async function countPdfPages(source) {
  const doc = await open(source);
  try {
    return doc.numPages;
  } finally {
    await doc.destroy();
  }
}

// The first page's size in PDF points: { width, height } (A4 595 x 842, Letter 612 x 792).
export async function pdfPageSize(source) {
  const doc = await open(source);
  try {
    const [, , width, height] = (await doc.getPage(1)).view;
    return { width: Math.round(width * 100) / 100, height: Math.round(height * 100) / 100 };
  } finally {
    await doc.destroy();
  }
}

// Returns { pages: [text of page 1, ...] }. Lines are joined with "\n".
export const NO_TEXT = "This PDF has no text layer (it looks like a scan or an image). Ask for a Word or plain-text version, or paste the text.";

export async function extractText(source) {
  const doc = await open(source);
  try {
    const pages = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const { items } = await page.getTextContent();
      let text = "";
      for (const item of items) {
        if (!("str" in item)) continue;
        text += item.str;
        if (item.hasEOL) text += "\n";
      }
      pages.push(
        text
          .split("\n")
          .map((line) => line.replace(/\s+/g, " ").trim())
          .filter(Boolean)
          .join("\n")
      );
    }
    // A scan or an image-only PDF has no text layer; say so rather than return nothing.
    const empty = !pages.some(Boolean);
    return empty ? { pages, empty, warning: NO_TEXT } : { pages };
  } finally {
    await doc.destroy();
  }
}

// The fonts the PDF actually uses, without the subset prefix ("ABCDEF+"):
// shows whether the resume's own font made it in or a fallback was used.
export async function listFonts(source) {
  const doc = await open(source);
  try {
    const names = new Set();
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const ops = await page.getOperatorList();
      ops.fnArray.forEach((fn, i) => {
        if (fn !== OPS.setFont) return;
        const font = page.commonObjs.get(ops.argsArray[i][0]);
        if (font?.name) names.add(font.name.replace(/^[A-Z]{6}\+/, ""));
      });
    }
    return [...names].sort();
  } finally {
    await doc.destroy();
  }
}
