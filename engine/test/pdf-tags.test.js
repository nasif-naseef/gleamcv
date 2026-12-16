// The PDF the engine prints is tagged and carries the page language, and a PDF
// without tags is one flag away. The text a parser reads is the same either way.
import { afterAll, describe, expect, it } from "vitest";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PDFDocument, PDFName, PDFString, PDFHexString } from "pdf-lib";
import { parseResumeText, readResumeFile } from "../lib/resume-file.js";
import { render } from "../lib/render.js";
import { extractText } from "../lib/text.js";
import { sourceFromPdf } from "../lib/source.js";
import { analyze } from "../lib/ats.js";

const dir = mkdtempSync(join(tmpdir(), "shortlist-tags-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));
const example = new URL("../examples/professional.json", import.meta.url).pathname;

async function catalog(path) {
  const doc = await PDFDocument.load(readFileSync(path));
  const lang = doc.catalog.get(PDFName.of("Lang"));
  return {
    tagged: doc.catalog.has(PDFName.of("StructTreeRoot")) && doc.catalog.has(PDFName.of("MarkInfo")),
    lang: lang instanceof PDFString || lang instanceof PDFHexString ? lang.decodeText() : null,
  };
}
const squash = (pages) => pages.join(" ").replace(/\s+/g, "");

describe("other scripts", () => {
  it("tags a Chinese resume zh, and reads a Persian half-space back", async () => {
    const zh = parseResumeText(JSON.stringify({ mode: "professional", info: { name: "王伟", subtitle: "软件工程师", userdesc: "负责公司数据平台的开发和维护工作" }, skills: ["数据分析", "产品策略"] })).resume;
    const z = join(dir, "zh.pdf");
    await render(zh, { out: z });
    expect((await catalog(z)).lang).toBe("zh");
    const fa = parseResumeText(JSON.stringify({ mode: "professional", theme: { language: "fa" }, info: { name: "علی رضایی", subtitle: "مهندس نرم‌افزار", userdesc: "کاهش پرداخت‌های ناموفق" } })).resume;
    const f = join(dir, "fa.pdf");
    await render(fa, { out: f });
    const text = (await extractText(f)).pages.join("\n");
    expect(text).toContain("نرم\u200cافزار");
    expect(text).toContain("پرداخت\u200cهای");
  });
});

describe("tagged PDFs", () => {
  it("are the default, with the page language, and keep the attached resume and the same text", async () => {
    const { resume } = await readResumeFile(example);
    const german = { ...resume, theme: { ...resume.theme, language: "de" } };
    const a = join(dir, "tagged.pdf");
    const b = join(dir, "plain.pdf");
    const tagged = await render(german, { out: a });
    const plain = await render(german, { out: b, tagged: false });
    expect(tagged).toMatchObject({ tagged: true, match: true });
    expect(await catalog(a)).toEqual({ tagged: true, lang: "de" });
    expect((await catalog(b)).tagged).toBe(false);
    expect(squash((await extractText(a)).pages)).toBe(squash((await extractText(b)).pages));
    expect(tagged.pages).toBe(plain.pages);
    const source = JSON.parse(await sourceFromPdf(new Uint8Array(readFileSync(a))));
    expect(source.resume.info.name).toBe(resume.info.name);
  }, 90_000);
});

describe("ats-check file size", () => {
  const { resume } = parseResumeText(readFileSync(example, "utf8"));
  const run = (bytes) => analyze(resume, { pages: ["x"], fonts: [], pageCount: 1, bytes }, {}).checks.find((c) => c.id === "size");
  it("passes under 100 KB, notes above it, warns above 2.5 MB, never fails", () => {
    expect(run(73_000)).toMatchObject({ status: "pass" });
    expect(run(129_000)).toMatchObject({ status: "info", title: "File size 129 KB" });
    expect(run(3_000_000)).toMatchObject({ status: "warn" });
  });
});
