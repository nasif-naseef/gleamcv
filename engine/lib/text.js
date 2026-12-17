// Text out of a PDF, the way an applicant tracking system's parser would see
// it: reading order, one string per page. Uses pdf.js, no native tools.
import { readFile } from "node:fs/promises";
import { PDFArray, PDFDocument, decodePDFRawStream } from "pdf-lib";
import { hasRtl, looksRtl, reorder, toLogical, unshape } from "./bidi.js";

// pdf.js is loaded the first time a PDF is read, not at start-up: it is the slowest import and
// most commands (format, validate, render without checks) never need it.
const pdfjs = () => import("pdfjs-dist/legacy/build/pdf.mjs");

async function open(source, extra = {}) {
  const { getDocument } = await pdfjs();
  const data = typeof source === "string" ? await readFile(source) : source;
  return getDocument({ data: new Uint8Array(data), useSystemFonts: false, disableFontFace: true, verbosity: 0, ...extra }).promise;
}

// pdf.js 6 has no destroy on the document; the loading task closes it and its worker.
const close = (doc) => doc.loadingTask.destroy();

export async function countPdfPages(source) {
  const doc = await open(source);
  try {
    return doc.numPages;
  } finally {
    await close(doc);
  }
}

// The first page's size in PDF points: { width, height } (A4 595 x 842, Letter 612 x 792).
export async function pdfPageSize(source) {
  const doc = await open(source);
  try {
    const [, , width, height] = (await doc.getPage(1)).view;
    return { width: Math.round(width * 100) / 100, height: Math.round(height * 100) / 100 };
  } finally {
    await close(doc);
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
    // pdf.js's guessed spaces in Arabic script are narrower than a real one (under 0.2em) and are dropped;
    // a Hebrew space is a real one down to 0.1em.
    const hebrew = /\p{Script=Hebrew}/u.test(drawn.join("")) && !/\p{Script=Arabic}/u.test(drawn.join(""));
    const cut = hebrew ? 0.1 : 0.2;
    const kept = drawn.filter((str, i) => !(/^\s+$/.test(str) && piece[i].width < cut * sizeOf(piece[i]))).join("");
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

// The letters a PDF says it means ("/ActualText") for each marked span, in page
// order, one list per page. Chrome writes one for every glyph whose font can't
// say what letter it is (a Chinese character from a CJK font, a Hindi or Thai
// mark, a joined Arabic letter), and pdf.js, which reads the font's own table
// instead, returns radicals (⼩ for 小), nothing, or the wrong mark. null for a
// span with other properties. Empty when the file can't be read this way.
async function actualTextsByPage(data) {
  try {
    const doc = await PDFDocument.load(data, { ignoreEncryption: true, updateMetadata: false });
    return doc.getPages().map((page) => {
      const contents = page.node.Contents();
      const parts = contents instanceof PDFArray ? contents.asArray().map((ref) => doc.context.lookup(ref)) : contents ? [contents] : [];
      const text = parts.map((stream) => Buffer.from(decodePDFRawStream(stream).decode()).toString("latin1")).join("\n");
      const spans = [];
      for (const m of text.matchAll(/\/Span\s*<<(.*?)>>\s*BDC/gs)) {
        const hex = m[1].match(/\/ActualText\s*<([0-9A-Fa-f\s]*)>/);
        const lit = m[1].match(/\/ActualText\s*\(((?:[^()\\]|\\.)*)\)/);
        spans.push(hex ? decodeUtf16(hex[1].replace(/\s+/g, "")) : lit ? decodeLiteral(lit[1]) : null);
      }
      return spans;
    });
  } catch {
    return [];
  }
}

function decodeUtf16(hex) {
  const bytes = Buffer.from(hex.length % 2 ? `${hex}0` : hex, "hex");
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes.subarray(2));
  return bytes.toString("latin1");
}
const decodeLiteral = (s) => decodeUtf16(Buffer.from(s.replace(/\\([()\\])/g, "$1"), "latin1").toString("hex"));

// Puts each marked span's own letters in place of what pdf.js read for it, for
// every script but Arabic and Hebrew, whose joined letters and direction the
// reader below already puts right. Spans are matched by order; if the counts
// differ the page is read as pdf.js gave it.
// pdf.js guesses a space where Indic letters are drawn apart, which it does after a virama
// (प् लेटफ़ॉर्म), where the next letter joins the one before in the same word.
const VIRAMA_GAP = /([\u094d\u09cd\u0a4d\u0acd\u0b4d\u0bcd\u0c4d\u0ccd\u0d4d\u0dcd])\s+(?=\p{L})/gu;
const RTL_LETTERS = /[\p{Script=Arabic}\p{Script=Hebrew}]/u;
function applyActualText(items, spans) {
  if (!spans?.length) return items;
  const begins = items.filter((i) => i.type === "beginMarkedContentProps" && i.tag === "Span" && i.id == null).length;
  if (begins !== spans.length) return items;
  let next = 0;
  const stack = [];
  let before = null; // the last text item seen, where a glyph pdf.js gave no item for belongs
  return items.flatMap((item) => {
    if (item.type === "beginMarkedContentProps" || item.type === "beginMarkedContent") {
      const actual = item.type === "beginMarkedContentProps" && item.tag === "Span" && item.id == null ? spans[next++] : null;
      stack.push(actual && !RTL_LETTERS.test(actual) ? { actual, used: false } : null);
      return [item];
    }
    if (item.type === "endMarkedContent") {
      const closed = stack.pop();
      // A half-space (ZWNJ, as in Persian "پرداخت‌های") is a glyph with no ink that pdf.js may give no item for:
      // put one where its span ended.
      if (closed && !closed.used && before && /^[\u200c\u200d]+$/.test(closed.actual)) {
        const t = [...before.transform];
        t[4] += before.width;
        return [{ str: closed.actual, dir: "ltr", width: 0, height: 0, transform: t, fontName: before.fontName, hasEOL: false }, item];
      }
      return [item];
    }
    if (!("str" in item)) return [item];
    if (item.str) before = item;
    const span = [...stack].reverse().find(Boolean);
    // pdf.js puts a space of its own between glyphs that are apart: leave those.
    if (!span) return [item];
    // A half-space (ZWNJ, as in Persian "پرداخت‌های") is a glyph with no ink: pdf.js reads it as nothing or a space.
    if (!span.used && /^[\u200c\u200d]+$/.test(span.actual)) {
      span.used = true;
      return [{ ...item, str: span.actual }];
    }
    if (!item.str.trim()) return [item];
    // A space pdf.js put in front of the glyph (a gap before it) stays.
    const lead = item.str.match(/^\s+/)?.[0] ?? "";
    const str = span.used ? lead : lead + span.actual;
    span.used = true;
    return [{ ...item, str }];
  });
}

// Returns { pages: [text of page 1, ...] }. Lines are joined with "\n".
export const NO_TEXT = "This PDF has no text layer (it looks like a scan or an image). Ask for a Word or plain-text version, or paste the text.";

export async function extractText(source) {
  const data = typeof source === "string" ? await readFile(source) : source;
  const doc = await open(data);
  try {
    const pages = [];
    const spans = await actualTextsByPage(data);
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const { items: marked } = await page.getTextContent({ includeMarkedContent: true });
      const items = applyActualText(marked, spans[n - 1]).filter((i) => "str" in i);
      // pdf.js sometimes lists a mark with no width of its own (क्) before the gap that precedes it.
      for (let i = 0; i + 1 < items.length; i++) {
        const [a, b] = [items[i], items[i + 1]];
        if (a.width === 0 && a.str.trim() && !b.str.trim() && b.transform[4] < a.transform[4] - 1) [items[i], items[i + 1]] = [b, a];
      }
      const lines = [[]];
      for (const item of items) {
        if (!("str" in item)) continue;
        lines.at(-1).push(item);
        if (item.hasEOL) lines.push([]);
      }
      pages.push(
        lines
          .map((line) => readLine(line).replace(/\s+/g, " ").replace(VIRAMA_GAP, "$1").trim())
          .filter(Boolean)
          .join("\n")
      );
    }
    // A scan or an image-only PDF has no text layer; say so rather than return nothing.
    const empty = !pages.some(Boolean);
    return empty ? { pages, empty, warning: NO_TEXT } : { pages };
  } finally {
    await close(doc);
  }
}

// The fonts the PDF actually uses, without the subset prefix ("ABCDEF+"):
// shows whether the resume's own font made it in or a fallback was used.
export async function listFonts(source) {
  const { OPS } = await pdfjs();
  // Since pdf.js 6 a font keeps its name only with fontExtraProperties.
  const doc = await open(source, { fontExtraProperties: true });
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
    await close(doc);
  }
}
