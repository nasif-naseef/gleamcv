// Text out of a PDF, the way an applicant tracking system's parser would see
// it: reading order, one string per page. Uses pdf.js, no native tools.
import { readFile } from "node:fs/promises";
import { getDocument, OPS } from "pdfjs-dist/legacy/build/pdf.mjs";
import { hasRtl, looksRtl, reorder, toLogical, unshape } from "./bidi.js";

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

// One line of text items in reading order. Items come in the order the page
// drew them, which is reading order between separate pieces of text (a title,
// then its dates). Within one piece, right-to-left text is drawn in visual
// order, and Chrome gives pdf.js an item per joined Arabic letter (each one
// carries its own /ActualText, which pdf.js doesn't read), so pdf.js can't put
// the word back in order itself. A piece is a run of items that continue each
// other on the line, left to right; each piece with Arabic or Hebrew in it is
// reordered as a whole (bidi.js) and its presentation forms read as letters.
// pdf.js also guesses spaces from gaps between items: in Arabic it finds one
// after a vowel mark (zero width) and in the gap after a letter that doesn't
// join the next; a narrower "space" than a real one is dropped there.
const sizeOf = (item) => Math.abs(item.transform[3]) || Math.abs(item.transform[0]) || 10;
export function readLine(items) {
  const pieces = [];
  let last = null;
  for (const item of items) {
    const x = item.transform[4];
    const size = sizeOf(item);
    // A mark sits over the letter before it, a little to the left of where
    // that letter ends; anything further back, or far ahead, starts a new piece.
    const continues = last && x >= last.x - 0.6 * size && x <= last.end + 1.5 * size;
    if (!continues) pieces.push([]);
    pieces.at(-1).push(item);
    last = { x, end: Math.max(continues ? last.end : -Infinity, x + item.width) };
  }
  const texts = pieces.map((piece) => {
    // pdf.js has already reordered an item with right-to-left text in it;
    // reordering it again gives the item back as drawn.
    const drawn = piece.map((item) => (hasRtl(item.str) ? reorder(item.str, item.dir === "rtl") : item.str));
    if (!hasRtl(drawn.join(""))) return drawn.join("");
    const kept = drawn.filter((str, i) => !(/^\s+$/.test(str) && piece[i].width < 0.2 * sizeOf(piece[i]))).join("");
    return unshape(toLogical(kept, looksRtl(kept)));
  });
  // Separate pieces are separate pieces of text (a heading, a title, a date,
  // a skill, an email): on a line with Arabic or Hebrew, where pdf.js adds no
  // space between them, keep them apart with one.
  const apart = texts.some(hasRtl);
  // A range of numbers on a right-to-left line ("2019 – 2022") is drawn from
  // the right, so it comes out as "2022 – 2019"; read it from its first one.
  // Dates with a Latin word ("Mar 2023 – Present") are drawn left to right.
  const range = /^(\s*)([^\s\p{L}]*\d[^\s\p{L}]*)(\s+[–—-]\s+)([^\s\p{L}]*\d[^\s\p{L}]*)(\s*)$/u;
  return (
    texts
      .map((text) => (apart && !hasRtl(text) ? text.replace(range, "$1$4$3$2$5") : text))
      .reduce((line, text) => (apart && line && !/\s$/.test(line) && !/^\s/.test(text) ? `${line} ${text}` : line + text), "")
      // A vowel mark belongs to the letter before it, never after a space.
      .replace(/\s+(?=\p{Mn})/gu, "")
  );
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
      const lines = [[]];
      for (const item of items) {
        if (!("str" in item)) continue;
        lines.at(-1).push(item);
        if (item.hasEOL) lines.push([]);
      }
      pages.push(
        lines
          .map((line) => readLine(line).replace(/\s+/g, " ").trim())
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
