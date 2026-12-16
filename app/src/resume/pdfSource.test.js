// @vitest-environment node
import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { MAX_PDF_BYTES, NO_SOURCE_MESSAGE, SOURCE_NAME, isPdf, sourceFromPdf } from "./pdfSource";
import { BACKUP_FORMAT, parseBackup } from "./library";
import { emptyResume } from "./model";

const backup = () => {
  const resume = emptyResume();
  resume.info.name = "Ada Lovelace";
  resume.info.subtitle = "Analyst — «engines»";
  return JSON.stringify({ format: BACKUP_FORMAT, version: 1, exportedAt: "2026-12-15T00:00:00.000Z", name: "Ada", resume });
};

async function pdf({ attach, compress = true, objectStreams = true } = {}) {
  const doc = await PDFDocument.create();
  doc.addPage().drawText("Ada Lovelace");
  if (attach) {
    await doc.attach(new TextEncoder().encode(attach), SOURCE_NAME, { mimeType: "application/json", afRelationship: "Source" });
  }
  return doc.save({ useObjectStreams: objectStreams, ...(compress ? {} : { compress: false }) });
}

describe("sourceFromPdf", () => {
  it("reads the backup back out of a PDF it was attached to", async () => {
    const text = backup();
    const out = await sourceFromPdf(await pdf({ attach: text }));
    expect(out).toBe(text);
    expect(parseBackup(out).resume.info.name).toBe("Ada Lovelace");
    expect(parseBackup(out).resume.info.subtitle).toBe("Analyst — «engines»");
  });

  it("works without object streams too", async () => {
    expect(await sourceFromPdf(await pdf({ attach: backup(), objectStreams: false }))).toBe(backup());
  });

  it("says clearly when a PDF has no Shortlist data", async () => {
    await expect(sourceFromPdf(await pdf())).rejects.toThrow(NO_SOURCE_MESSAGE);
  });

  it("ignores attachments that aren't a Shortlist backup", async () => {
    await expect(sourceFromPdf(await pdf({ attach: '{"hello":1}' }))).rejects.toThrow(NO_SOURCE_MESSAGE);
    await expect(sourceFromPdf(await pdf({ attach: "not json" }))).rejects.toThrow(NO_SOURCE_MESSAGE);
  });

  it("refuses files that aren't PDFs, and oversized ones", async () => {
    await expect(sourceFromPdf(new TextEncoder().encode("{}"))).rejects.toThrow("isn't a PDF");
    const big = new Uint8Array(MAX_PDF_BYTES + 1);
    big.set(new TextEncoder().encode("%PDF-1.7"));
    await expect(sourceFromPdf(big)).rejects.toThrow("too large");
    expect(isPdf(new TextEncoder().encode("%PDF-1.4"))).toBe(true);
  });

  it("refuses an attachment that inflates past the cap", async () => {
    const huge = JSON.stringify({ format: BACKUP_FORMAT, pad: "x".repeat(3 * 1024 * 1024) });
    await expect(sourceFromPdf(await pdf({ attach: huge }))).rejects.toThrow(NO_SOURCE_MESSAGE);
  });
});

describe("a crafted PDF", () => {
  it("does not freeze the search for our attachment (page-12)", async () => {
    // 100,000 markers, none with a stream: the search used to be quadratic.
    const marker = "1 0 obj << /Type /EmbeddedFile >> endobj\n";
    const body = new TextEncoder().encode(`%PDF-1.7\n${marker.repeat(100000)}%%EOF`);
    const started = performance.now();
    await expect(sourceFromPdf(body)).rejects.toThrow(NO_SOURCE_MESSAGE);
    expect(performance.now() - started).toBeLessThan(1000);
  });

  it("still finds ours when other embedded files come first", async () => {
    const doc = await PDFDocument.create();
    doc.addPage();
    await doc.attach(new TextEncoder().encode("hello"), "notes.txt", { mimeType: "text/plain" });
    await doc.attach(new TextEncoder().encode(backup()), SOURCE_NAME, { mimeType: "application/json", afRelationship: "Source" });
    expect(await sourceFromPdf(await doc.save({ useObjectStreams: false }))).toBe(backup());
  });
});
