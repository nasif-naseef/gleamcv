// Reading a printed PDF with poppler (pdftotext, pdfinfo, pdftoppm), which the
// engine's own checks use too. Everything here works on a Buffer or a path.
import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const MAX = 64 * 1024 * 1024;

// Runs `fn(path)` with the PDF written to a temporary file.
export async function withPdf(pdf, fn) {
  const dir = await mkdtemp(join(tmpdir(), "looks-pdf-"));
  const path = join(dir, "doc.pdf");
  try {
    await writeFile(path, pdf);
    return await fn(path, dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export const pageCount = (pdf) =>
  withPdf(pdf, async (path) => Number(/^Pages:\s+(\d+)/m.exec((await run("pdfinfo", [path])).stdout)?.[1] ?? 0));

// Words with their boxes, per page: [{ n, width, height, words: [{ x0, y0, x1, y1, text }] }] in points.
export const words = (pdf) =>
  withPdf(pdf, async (path) => {
    const { stdout } = await run("pdftotext", ["-bbox", path, "-"], { maxBuffer: MAX });
    const pages = [];
    for (const chunk of stdout.split("<page ").slice(1)) {
      const head = /width="([\d.]+)" height="([\d.]+)"/.exec(chunk);
      const list = [...chunk.matchAll(/<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)<\/word>/g)].map((m) => ({
        x0: +m[1], y0: +m[2], x1: +m[3], y1: +m[4], text: m[5].replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'"),
      }));
      pages.push({ n: pages.length + 1, width: +head[1], height: +head[2], words: list });
    }
    return pages;
  });

// The fonts a PDF embeds, from pdffonts: [{ name, type, embedded }]. A face Chrome had to fake (a bold the
// family does not have) is written as Type 3 glyphs, which carry no space characters in the text.
export const fonts = (pdf) =>
  withPdf(pdf, async (path) => {
    const lines = (await run("pdffonts", [path])).stdout.split("\n");
    // Fixed columns: the dashes under the header give each column's start and width.
    const cols = [...(lines[1] ?? "").matchAll(/-+/g)].map((m) => [m.index, m.index + m[0].length]);
    return lines.slice(2).filter((l) => l.trim()).map((line) => {
      const cell = (i) => (cols[i] ? line.slice(cols[i][0], i === cols.length - 1 ? undefined : cols[i + 1][0]).trim() : "");
      return { name: cell(0), type: cell(1), embedded: cell(3) === "yes" };
    });
  });

// The text in the order the file stores it (what a parser reads), one string per page.
export const rawText = (pdf) =>
  withPdf(pdf, async (path) => (await run("pdftotext", ["-raw", path, "-"], { maxBuffer: MAX })).stdout.split("\f").slice(0, -1));

// Page pictures as PNG files in `dir` (page-1.png ...); returns their paths.
export async function pictures(pdf, dir, { dpi = 60, prefix = "page", pages } = {}) {
  return withPdf(pdf, async (path) => {
    const args = ["-png", "-r", String(dpi)];
    if (pages) args.push("-f", "1", "-l", String(pages));
    await run("pdftoppm", [...args, path, join(dir, prefix)]);
    const { readdir } = await import("node:fs/promises");
    return (await readdir(dir)).filter((f) => f.startsWith(`${prefix}-`) && f.endsWith(".png")).sort().map((f) => join(dir, f));
  });
}

// Page one as a small grey picture: { width, height, data } (0 black, 255 white).
export const thumbnail = (pdf, width = 96, height = 136) =>
  withPdf(pdf, async (path) => {
    const { stdout } = await run("pdftoppm", ["-gray", "-f", "1", "-l", "1", "-scale-to-x", String(width), "-scale-to-y", String(height), path], { encoding: "buffer", maxBuffer: MAX });
    // PGM (P5): "P5\nW H\n255\n" then bytes.
    let at = 0;
    const token = () => {
      while (stdout[at] === 0x20 || stdout[at] === 0x0a) at++;
      let s = "";
      while (stdout[at] !== 0x20 && stdout[at] !== 0x0a) s += String.fromCharCode(stdout[at++]);
      return s;
    };
    token();
    const w = Number(token());
    const h = Number(token());
    token();
    at++;
    return { width: w, height: h, data: stdout.subarray(at, at + w * h) };
  });

export { readFile };

// Page pictures as raw pixels, one { width, height, data } per page (RGB), for exact comparison.
export const pixels = (pdf, dpi = 50) =>
  withPdf(pdf, async (path) => {
    const { stdout } = await run("pdftoppm", ["-r", String(dpi), path], { encoding: "buffer", maxBuffer: MAX });
    // Several PPM (P6) images one after another: "P6\nW H\n255\n" then W*H*3 bytes.
    const out = [];
    let at = 0;
    while (at < stdout.length) {
      const token = () => {
        while (stdout[at] === 0x20 || stdout[at] === 0x0a) at++;
        let s = "";
        while (stdout[at] !== 0x20 && stdout[at] !== 0x0a) s += String.fromCharCode(stdout[at++]);
        return s;
      };
      token();
      const width = Number(token());
      const height = Number(token());
      token();
      at++;
      out.push({ width, height, data: stdout.subarray(at, at + width * height * 3) });
      at += width * height * 3;
    }
    return out;
  });
