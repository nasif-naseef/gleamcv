import { describe, expect, it } from "vitest";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { compareContent, compareFiles, contentOf, readContent, resumeLines } from "../lib/compare.js";
import { render } from "../lib/render.js";
import { parseResumeText } from "../lib/resume-file.js";

const example = new URL("../examples/professional.json", import.meta.url).pathname;
const cli = new URL("../cli.js", import.meta.url).pathname;
const backup = () => JSON.parse(readFileSync(example, "utf8"));

describe("compare: short lines and other scripts", () => {
  it("notices skills, education and a company that were deleted", async () => {
    const source = await readContent(example);
    const copy = backup();
    copy.resume.skills = [];
    copy.resume.education = [];
    const result = compareContent(source, contentOf(copy));
    expect(result.ok).toBe(false);
    expect(result.source.exactChecked).toBeGreaterThan(3);
    expect(result.source.total).toBeGreaterThan(result.source.lines);
    const gone = backup().resume.skills[0].replace(/\*\*/g, "");
    expect(result.missing.map((m) => m.line)).toContain(gone);
    const noCompany = backup();
    const last = noCompany.resume.experience.length - 1;
    const company = noCompany.resume.experience[last].company;
    noCompany.resume.experience[last].company = "";
    noCompany.resume.experience.forEach((e) => (e.expdesc = e.expdesc.replaceAll(company, "it")));
    expect(compareContent(source, contentOf(noCompany)).missing.map((m) => m.line)).toContain(company);
  });

  it("doesn't flag a reformatted date or a page number", () => {
    const source = { kind: "text", lines: ["04/2022 – 06/2023", "Jan 2021", "3"] };
    expect(compareContent(source, { kind: "text", lines: ["Apr 2022 to Jun 2023"] }).ok).toBe(true);
  });

  it("sees a changed number in Persian, Arabic-Indic, Devanagari and full-width digits", () => {
    for (const [a, b] of [["۴۵٪", "۹۵٪"], ["٤٥٪", "٩٥٪"], ["४५%", "९५%"], ["４５％", "９５％"], ["۴۰٬۰۰۰", "۴۰۰٬۰۰۰"]]) {
      const r = compareContent({ kind: "text", lines: [`Cut costs by ${a} in one year`] }, { kind: "text", lines: [`Cut costs by ${b} in one year`] });
      expect(r.newNumbers.length, a).toBeGreaterThan(0);
    }
    const same = compareContent({ kind: "text", lines: ["Cut costs by ۴۵٪ in one year"] }, { kind: "text", lines: ["Cut costs by 45% in one year"] });
    expect(same.newNumbers).toEqual([]);
  });

  it("judges Chinese and Japanese lines, so a resume with its content deleted is not approved", () => {
    const zh = { kind: "text", lines: ["负责公司数据平台的开发和维护工作", "软件工程师", "把延迟降低了百分之四十"] };
    expect(compareContent(zh, { kind: "text", lines: ["姓名"] }).ok).toBe(false);
    expect(compareContent(zh, zh).ok).toBe(true);
    const ja = { kind: "text", lines: ["データ基盤の開発と保守を担当しました", "ソフトウェアエンジニア"] };
    expect(compareContent(ja, { kind: "text", lines: ["氏名"] }).missing.length).toBe(2);
  });

  it("doesn't approve content the target added in lowercase, or a number that moved", async () => {
    const source = await readContent(example);
    const edit = (f) => {
      const c = backup();
      f(c.resume);
      return compareContent(source, contentOf(c));
    };
    expect(edit(() => {}).ok).toBe(true);
    expect(edit((r) => r.skills.push("kubernetes", "rust")).added.map((a) => a.line)).toEqual(expect.arrayContaining(["kubernetes", "rust"]));
    expect(edit((r) => (r.experience[0].expdesc += "\nbecame chief executive of the whole company")).ok).toBe(false);
    expect(edit((r) => (r.education[0].course = "phd in machine learning")).ok).toBe(false);
    expect(edit((r) => (r.experience[0].company = "ledgerline ltd")).ok).toBe(false);
    expect(edit((r) => (r.experience[0].expdesc = r.experience[0].expdesc.replace("31%", "3,1%"))).newNumbers).toContain("3,1");
    const moved = edit((r) => {
      const l = r.experience[0].expdesc.split("\n");
      l[1] = l[1].replace("**31%** ", "");
      l[2] += " by 31%";
      r.experience[0].expdesc = l.join("\n");
    });
    expect(moved.ok).toBe(false);
  });

  it("a Chinese or Japanese line compared with itself passes, digits and Latin words included", () => {
    const zh = { kind: "text", lines: ["将失败支付减少31%，覆盖4000名客户", "软件工程师 Python"] };
    expect(compareContent(zh, zh).ok).toBe(true);
    const ja = { kind: "text", lines: ["決済の失敗を31%減らし、4000社に提供", "ソフトウェアエンジニア SQL"] };
    expect(compareContent(ja, ja).ok).toBe(true);
  });

  it("reads Kangxi radicals as the letters they stand for", () => {
    expect(compareContent({ kind: "text", lines: ["软件工程师"] }, { kind: "text", lines: ["软件⼯程师"] }).ok).toBe(true);
  });
});

describe("compare", () => {
  it("finds nothing to report between a resume and itself", async () => {
    const result = await compareFiles(example, example);
    expect(result).toMatchObject({ ok: true, coverage: 1, missing: [], newNumbers: [], newNames: [] });
    expect(result.source.lines).toBeGreaterThan(5);
  });

  it("flags lost lines, new numbers and new names in a tailored copy", async () => {
    const copy = backup();
    copy.resume.skills.push("Mixpanel");
    copy.resume.experience[0].expdesc += "\nRan fraud prevention reviews with the AWS team every 12 days.";
    const lost = copy.resume.experience[1].expdesc.split("\n")[0];
    copy.resume.experience[1].expdesc = copy.resume.experience[1].expdesc.split("\n").slice(1).join("\n");

    const result = compareContent(await readContent(example), contentOf(copy));
    expect(result.ok).toBe(false);
    expect(result.missing.map((m) => m.line)).toContain(lost.replace(/\*\*/g, "").trim());
    expect(result.newNumbers).toEqual(["12"]);
    expect(result.newNames).toEqual(expect.arrayContaining(["Mixpanel", "AWS"]));
    expect(result.coverage).toBeLessThan(1);
  });

  it("doesn't flag a reworded line that keeps its words, or the same number written another way", () => {
    const source = { kind: "text", lines: ["Cut failed payments by 31%, worth £1,200,000 a year, at Ledgerline."] };
    const target = { kind: "text", lines: ["At Ledgerline, cut failed payments by 31% (worth £1200000 a year)."] };
    expect(compareContent(source, target)).toMatchObject({ ok: true, missing: [], newNumbers: [], newNames: [] });
  });

  it("checks an import: the old CV's PDF against the new resume file", async () => {
    const dir = mkdtempSync(join(tmpdir(), "shortlist-compare-"));
    const { resume } = parseResumeText(readFileSync(example, "utf8"));
    const pdf = join(dir, "old.pdf");
    await render(resume, { out: pdf });
    const faithful = await compareFiles(pdf, example);
    expect(faithful.missing).toEqual([]);
    expect(faithful.newNumbers).toEqual([]);

    const partial = backup();
    partial.resume.certificates = [];
    const partialPath = join(dir, "resume.json");
    writeFileSync(partialPath, JSON.stringify(partial));
    const result = await compareFiles(pdf, partialPath);
    expect(result.missing.length).toBeGreaterThan(0);
  }, 60_000);

  it("reads every printed field: a printed example and its file match both ways, in all three modes", async () => {
    const dir = mkdtempSync(join(tmpdir(), "shortlist-compare-"));
    for (const mode of ["student", "professional", "developer"]) {
      const file = new URL(`../examples/${mode}.json`, import.meta.url).pathname;
      const { resume } = parseResumeText(readFileSync(file, "utf8"));
      const pdf = join(dir, `${mode}.pdf`);
      await render(resume, { out: pdf });
      for (const [a, b] of [[pdf, file], [file, pdf]]) {
        const result = await compareFiles(a, b);
        expect({ mode, missing: result.missing, newNumbers: result.newNumbers, newNames: result.newNames }).toEqual({
          mode,
          missing: [],
          newNumbers: [],
          newNames: [],
        });
      }
    }
  }, 90_000);

  it("ignores the page's own words in another language (Umgesetzt mit, Muttersprache)", async () => {
    const dir = mkdtempSync(join(tmpdir(), "shortlist-compare-"));
    const file = join(dir, "de.json");
    const copy = JSON.parse(readFileSync(new URL("../examples/developer.json", import.meta.url), "utf8"));
    copy.resume.theme = { ...copy.resume.theme, language: "de" };
    writeFileSync(file, JSON.stringify(copy));
    const pdf = join(dir, "de.pdf");
    await render(parseResumeText(JSON.stringify(copy)).resume, { out: pdf });
    for (const [a, b] of [[pdf, file], [file, pdf]]) {
      expect(await compareFiles(a, b)).toMatchObject({ missing: [], newNumbers: [], newNames: [] });
    }
  }, 60_000);

  it("lists a resume's printed lines, header first", () => {
    const { resume } = parseResumeText(readFileSync(example, "utf8"));
    const lines = resumeLines(resume);
    expect(lines[0]).toBe(resume.info.name);
    expect(lines).toContain(resume.experience[0].company);
  });

  it("works from the command line, and refuses Word files with a way out", () => {
    const run = spawnSync(process.execPath, [cli, "compare", example, example, "--json"], { encoding: "utf8" });
    expect(run.status).toBe(0);
    expect(JSON.parse(run.stdout).ok).toBe(true);
    const word = spawnSync(process.execPath, [cli, "compare", "old.docx", example], { encoding: "utf8" });
    expect(word.status).toBe(1);
    expect(word.stderr).toMatch(/Save it as PDF or plain text/);
    expect(spawnSync(process.execPath, [cli, "compare", example], { encoding: "utf8" }).status).toBe(2);
  });

  it("refuses a PDF with no text layer instead of matching everything against nothing", async () => {
    const { launchBrowser } = await import("../lib/browser.js");
    const { extractText } = await import("../lib/text.js");
    const browser = await launchBrowser();
    let blank;
    try {
      const page = await browser.newPage();
      await page.setContent("<body style='background:#eee'></body>");
      blank = await page.pdf();
    } finally {
      await browser.close();
    }
    const dir = mkdtempSync(join(tmpdir(), "shortlist-scan-"));
    const path = join(dir, "scan.pdf");
    writeFileSync(path, blank);
    expect(await extractText(path)).toMatchObject({ empty: true, warning: expect.stringMatching(/no text layer/) });
    await expect(readContent(path)).rejects.toThrow(/no text layer/);
    const cliRun = spawnSync(process.execPath, [cli, "text", path], { encoding: "utf8" });
    expect(cliRun.status).toBe(1);
    expect(cliRun.stderr).toMatch(/no text layer/);
  });
});
