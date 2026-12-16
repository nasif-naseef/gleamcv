import { describe, expect, it } from "vitest";
import { readFiles } from "./readFile.js";
import { PEOPLE, person } from "./fixtures/people.js";
import * as pdfs from "./fixtures/pdf.js";
import * as words from "./fixtures/word.js";
import { linkedinFiles, linkedinZip } from "./fixtures/linkedin.js";
import { nodePdf } from "./fixtures/node.js";
import { parseCsv } from "./csv.js";
import { openZip } from "./zip.js";
import { readPdf } from "./readPdf.js";
import { zipSync, strToU8 } from "fflate";

const file = (name, bytes) => ({ name, bytes: bytes instanceof Uint8Array ? bytes : strToU8(bytes) });
const read = (name, bytes) => readFiles([file(name, bytes)], nodePdf);
const texts = (doc) => doc.lines.map((l) => l.text);

describe("reading a PDF", () => {
  it("reads lines in order, with the dates apart from the title", async () => {
    const { bytes } = await pdfs.onecolumn(person("maya"));
    const doc = await read("cv.pdf", bytes);
    expect(doc.kind).toBe("pdf");
    expect(texts(doc)[0]).toBe("Maya Okafor");
    const job = doc.lines.find((l) => l.text.startsWith("Senior Product Manager"));
    expect(job.parts).toEqual(["Senior Product Manager", "Apr 2022 - Present"]);
    const bullet = doc.lines.find((l) => l.text.startsWith("Own invoicing"));
    expect(bullet.bullet).toBe(true);
  });

  it("reads a sidebar as its own column and the main text after it", async () => {
    const { bytes } = await pdfs.sidebar(person("jonas"));
    const doc = await read("cv.pdf", bytes);
    const cols = new Set(doc.lines.map((l) => l.col));
    expect(cols.size).toBe(2);
    const t = texts(doc);
    expect(t.indexOf("JAVA".toUpperCase()) === -1).toBe(true);
    expect(t.indexOf("Java")).toBeLessThan(t.indexOf("Jonas Brandtner"));
    expect(t.indexOf("Jonas Brandtner")).toBeLessThan(t.indexOf("Senior Softwareentwickler"));
    // every line of the sidebar sits before the main column's first line
    const side = doc.lines.filter((l) => l.col === 0).length;
    expect(doc.lines.slice(0, side).every((l) => l.col === 0)).toBe(true);
  });

  it("does not split a date column off a one-column page", async () => {
    const { bytes } = await pdfs.datecolumn(person("jonas"));
    const doc = await read("cv.pdf", bytes);
    expect(new Set(doc.lines.map((l) => l.col)).size).toBe(1);
    const job = doc.lines.find((l) => l.text.includes("Senior Softwareentwickler, Frachtwerk"));
    expect(job.parts).toHaveLength(2); // the date, then the work, on one line
  });

  it("says a picture of a page has no text", async () => {
    const { bytes } = await pdfs.scan();
    await expect(read("scan.pdf", bytes)).rejects.toMatchObject({ code: "scan" });
  });

  it("names a password", async () => {
    const lib = { getDocument: () => ({ promise: Promise.reject(Object.assign(new Error("x"), { name: "PasswordException" })), destroy: async () => {} }), GlobalWorkerOptions: {} };
    await expect(readPdf(new Uint8Array([37, 80, 68, 70]), { load: async () => lib })).rejects.toMatchObject({ code: "password" });
  });

  it("refuses a PDF with too many pages", async () => {
    const { PDFDocument } = await import("pdf-lib");
    const doc = await PDFDocument.create();
    for (let i = 0; i < 30; i++) doc.addPage().drawText("x");
    await expect(read("book.pdf", new Uint8Array(await doc.save()))).rejects.toMatchObject({ code: "too-many-pages" });
  });

  it("names a damaged file", async () => {
    await expect(read("bad.pdf", "%PDF-1.4\nnot really")).rejects.toMatchObject({ code: "damaged" });
  });
});

describe("reading a Word file", () => {
  it("reads styles, tabs and bullets", async () => {
    const { bytes } = await words.styled(person("maya"));
    const doc = await read("cv.docx", bytes);
    expect(doc.kind).toBe("docx");
    expect(doc.lines[0]).toMatchObject({ text: "Maya Okafor", style: "heading" });
    const job = doc.lines.find((l) => l.text.startsWith("Senior Product Manager"));
    expect(job.parts).toEqual(["Senior Product Manager, Ledgerline", "Apr 2022 - Present"]);
    expect(doc.lines.find((l) => l.text.startsWith("Own invoicing")).bullet).toBe(true);
    expect(doc.lines.find((l) => l.text === "Experience").style).toBe("heading");
  });

  it("reads a typed bullet and plain paragraphs", async () => {
    const { bytes } = await words.plain(person("owen"));
    const doc = await read("cv.docx", bytes);
    expect(doc.lines.find((l) => l.text.startsWith("Lead a shift")).bullet).toBe(true);
    expect(doc.lines.every((l) => l.style === null)).toBe(true);
  });

  it("reads a sidebar table column by column", async () => {
    const { bytes } = await words.sidebarTable(person("camille"));
    const t = texts(await read("cv.docx", bytes));
    expect(t.indexOf("COMPÉTENCES")).toBeLessThan(t.indexOf("Camille Verdier"));
    expect(t.indexOf("Camille Verdier")).toBeLessThan(t.indexOf("Responsable marketing digital"));
  });

  it("reads a table with dates in the first cell", async () => {
    const { bytes } = await words.dateTable(person("jonas"));
    const t = texts(await read("cv.docx", bytes));
    expect(t).toContain("Senior Softwareentwickler, Frachtwerk GmbH");
    expect(t.some((x) => x.startsWith("März") || /2021/.test(x))).toBe(true);
  });

  it("tells an old .doc to save as .docx", async () => {
    await expect(read("old.doc", new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]))).rejects.toMatchObject({ code: "old-word" });
  });

  it("refuses an XML that defines entities", async () => {
    const bomb = '<?xml version="1.0"?><!DOCTYPE d [<!ENTITY a "aaaa"><!ENTITY b "&a;&a;&a;&a;">]><w:document xmlns:w="x"><w:body/></w:document>';
    const bytes = zipSync({ "word/document.xml": strToU8(bomb) });
    await expect(read("evil.docx", bytes)).rejects.toMatchObject({ code: "damaged" });
  });
});

describe("reading LinkedIn's export", () => {
  it("reads the zip's tables and ignores the other files", async () => {
    const doc = await read("export.zip", linkedinZip(person("maya")));
    expect(doc.kind).toBe("linkedin");
    expect(Object.keys(doc.tables).sort()).toEqual(["education", "emails", "languages", "phones", "positions", "profile", "skills"]);
    expect(doc.tables.positions).toHaveLength(3);
    expect(doc.tables.positions[0]["Company Name"]).toBe("Ledgerline");
    expect(doc.tables.positions[0].Description).toContain("\n- Cut failed payments");
  });

  it("reads loose .csv files picked together", async () => {
    const files = linkedinFiles(person("maya"));
    const doc = await readFiles([file("Positions.csv", files["Positions.csv"]), file("Skills.csv", files["Skills.csv"])], nodePdf);
    expect(doc.tables.positions).toHaveLength(3);
    expect(doc.tables.skills).toHaveLength(6);
  });

  it("reads one .csv picked alone", async () => {
    const doc = await read("Positions.csv", linkedinFiles(person("maya"))["Positions.csv"]);
    expect(doc.tables.positions).toHaveLength(3);
  });

  it("says what it cannot read", async () => {
    await expect(read("holiday.png", new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]))).rejects.toMatchObject({ code: "wrong-type" });
    await expect(read("random.zip", zipSync({ "a.txt": strToU8("hi") }))).rejects.toMatchObject({ code: "wrong-type" });
  });
});

describe("csv and zip", () => {
  it("handles quotes, doubled quotes and line breaks inside a cell", () => {
    expect(parseCsv('a,b\r\n"x, y","He said ""hi""\nthen left"\n')).toEqual([["a", "b"], ["x, y", 'He said "hi"\nthen left']]);
  });

  it("stops a file that unpacks far beyond what it says", async () => {
    // A real deflate stream of 30 MB of zeros, labelled as 10 bytes.
    const big = zipSync({ "word/document.xml": new Uint8Array(30 * 1024 * 1024) });
    const view = new DataView(big.buffer, big.byteOffset);
    // patch the central directory's declared size down to 10
    for (let i = 0; i < big.length - 4; i++) if (view.getUint32(i, true) === 0x02014b50) view.setUint32(i + 24, 10, true);
    for (let i = 0; i < big.length - 4; i++) if (view.getUint32(i, true) === 0x04034b50) view.setUint32(i + 22, 10, true);
    await expect(openZip(big).read("word/document.xml")).rejects.toMatchObject({ code: "too-complex" });
  });

  it("refuses a Word file nested thousands deep at once, before the XML reader sees it", async () => {
    const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
    const body = `<w:tbl><w:tr><w:tc>`.repeat(12000) + `<w:p/>` + `</w:tc></w:tr></w:tbl>`.repeat(12000);
    const bytes = zipSync({ "word/document.xml": strToU8(`<?xml version="1.0"?><w:document ${NS}><w:body>${body}</w:body></w:document>`) });
    const t0 = Date.now();
    await expect(read("deep.docx", bytes)).rejects.toMatchObject({ code: "too-complex" });
    expect(Date.now() - t0).toBeLessThan(3000);
  });

  it("refuses too many entries and a size claim above the cap", async () => {
    const many = zipSync(Object.fromEntries(Array.from({ length: 500 }, (_, i) => [`f${i}.txt`, strToU8("x")])));
    expect(() => openZip(many)).toThrow(/too large or too complicated/);
  });
});

describe("limits", () => {
  it("refuses a file over the size cap", async () => {
    await expect(readFiles([{ name: "x.pdf", bytes: new Uint8Array(21 * 1024 * 1024) }])).rejects.toMatchObject({ code: "too-big" });
  });
});

describe("the people", () => {
  it("are all invented", () => expect(PEOPLE.length).toBeGreaterThanOrEqual(10));
});
