// The resume carried inside a PDF: attach, then read back. No browser needed;
// the PDF is a tiny one made with pdf-lib.
import { afterAll, describe, expect, it } from "vitest";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { PDFDocument, PDFName } from "pdf-lib";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { SOURCE_NAME, attachSource } from "../lib/source.js";
import { readResumeFile, ResumeFileError } from "../lib/resume-file.js";
import { extractText } from "../lib/text.js";

const seed = JSON.parse(readFileSync(new URL("./fixtures/seed.json", import.meta.url), "utf8"));
const dir = mkdtempSync(join(tmpdir(), "gleamcv-source-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

async function tinyPdf() {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont("Helvetica");
  doc.addPage().drawText("Jane Doe", { x: 50, y: 700, font });
  return doc.save();
}

describe("attachSource", () => {
  it("carries only what the printed document shows", async () => {
    const resume = structuredClone(seed);
    resume.letter = { ...resume.letter, body: "I want 170k" };
    resume.sections = { ...resume.sections, hidden: ["projects"] };
    const secret = JSON.stringify(resume.projects);
    expect(secret.length).toBeGreaterThan(10);
    const read = async (doc) => {
      const out = join(dir, `shown-${doc}.pdf`);
      writeFileSync(out, await attachSource(await tinyPdf(), resume, { doc }));
      return JSON.stringify((await readResumeFile(out)).resume);
    };
    const asResume = await read("resume");
    expect(asResume).not.toContain("170k");
    expect(asResume).not.toContain(JSON.stringify(resume.projects[0]));
    const asLetter = await read("letter");
    expect(asLetter).toContain("170k");
    expect(asLetter).not.toContain(resume.experience[0].company);
  });

  it("attaches the backup, which reads back losslessly as the same resume", async () => {
    const { resume } = await readResumeFile(new URL("./fixtures/seed.json", import.meta.url).pathname);
    const out = join(dir, "cv.pdf");
    writeFileSync(out, await attachSource(await tinyPdf(), resume, { name: "Main" }));
    const back = await readResumeFile(out);
    expect(back.format).toBe("pdf");
    expect(back.name).toBe("Main");
    expect(back.resume).toEqual(resume);
  });

  it("is a standard attachment, named and marked as the source, and leaves the text alone", async () => {
    const out = join(dir, "std.pdf");
    writeFileSync(out, await attachSource(await tinyPdf(), seed));
    const doc = await getDocument({ data: new Uint8Array(readFileSync(out)), verbosity: 0 }).promise;
    // pdf.js 6 returns a Map of attachments; older versions returned an object.
    const attachments = await doc.getAttachments();
    // The content is fetched by the attachment's id, which is the Map's key.
    const found = [];
    for (const [id, { filename }] of attachments) found.push({ filename, content: await doc.getAttachmentContent(id) });
    await doc.loadingTask.destroy();
    expect(found.map((a) => a.filename)).toEqual([SOURCE_NAME]);
    expect(JSON.parse(new TextDecoder().decode(found[0].content))).toMatchObject({ format: "shortlist", version: 1 });
    const lib = await PDFDocument.load(readFileSync(out));
    const files = lib.catalog.lookup(PDFName.of("Names")).lookup(PDFName.of("EmbeddedFiles")).lookup(PDFName.of("Names"));
    expect(files.lookup(1).get(PDFName.of("AFRelationship"))).toBe(PDFName.of("Source"));
    expect(lib.catalog.lookup(PDFName.of("AF")).size()).toBe(1);
    expect((await extractText(out)).pages).toEqual(["Jane Doe"]);
  });

  it("explains a PDF that carries no resume", async () => {
    const out = join(dir, "plain.pdf");
    writeFileSync(out, await tinyPdf());
    await expect(readResumeFile(out)).rejects.toThrow(ResumeFileError);
    await expect(readResumeFile(out)).rejects.toThrow(/no GleamCV resume data/);
  });

  it("is read by the CLI like any resume file", async () => {
    const out = join(dir, "cli.pdf");
    writeFileSync(out, await attachSource(await tinyPdf(), seed));
    const cli = new URL("../cli.js", import.meta.url).pathname;
    const result = spawnSync(process.execPath, [cli, "validate", out, "--json"], { encoding: "utf8" });
    expect(JSON.parse(result.stdout)).toMatchObject({ ok: true, format: "pdf", person: "Jane Doe" });
  });
});
