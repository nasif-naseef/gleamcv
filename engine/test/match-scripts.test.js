// match_job_ad on ads in other scripts: it says what it could not read, and lists the resume's own skills the ad mentions.
import { describe, expect, it } from "vitest";
import { matchAd } from "../lib/match.js";
import { parseResumeText } from "../lib/resume-file.js";
import { pdfLanguage } from "../lib/scripts.js";

const resume = (skills, extra = {}) => parseResumeText(JSON.stringify({ mode: "professional", info: { name: "A" }, skills, ...extra })).resume;

describe("job ads in other scripts", () => {
  it("lists the resume's Chinese skills that a Chinese ad mentions, and says what it could not read", () => {
    const r = matchAd(resume(["数据分析", "产品策略", "Python"]), "熟悉数据分析和产品策略，具备Python和SQL经验");
    const has = r.terms.filter((t) => t.found).map((t) => t.term);
    expect(has).toEqual(expect.arrayContaining(["数据分析", "产品策略", "Python"]));
    expect(r.terms.find((t) => t.term === "SQL").found).toBe(false);
    expect(r.note).toMatch(/not in Latin letters/);
  });
  it("does the same for Arabic, and adds no note to an English ad", () => {
    const ar = matchAd(resume(["تحليل البيانات"]), "نبحث عن خبرة في تحليل البيانات وإدارة المنتجات وPython");
    expect(ar.terms.find((t) => t.term === "تحليل البيانات").found).toBe(true);
    expect(ar.note).toBeDefined();
    expect(matchAd(resume(["Python"]), "We need Python and Kafka experience, Kafka daily.").note).toBeUndefined();
  });
});

describe("the PDF's language tag", () => {
  it("is read from the text for scripts the page languages don't list", () => {
    expect(pdfLanguage(resume(["数据分析", "产品策略"], { info: { name: "王", subtitle: "软件工程师" } }))).toBe("zh");
    expect(pdfLanguage(resume(["データ分析", "ソフトウェア"], { info: { name: "山田", subtitle: "ソフトウェアエンジニア" } }))).toBe("ja");
    expect(pdfLanguage(resume(["Python"]))).toBe("en");
    expect(pdfLanguage(resume(["Python"], { theme: { language: "de" } }))).toBe("de");
  });
});
