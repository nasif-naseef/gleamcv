// A real page printed in each script, read back as a parser would read it.
// Chinese and Japanese come back from some PDF readers as radicals, Hindi and
// Thai lose their marks, Hebrew loses the spaces in a name: the text layer
// has the right letters in /ActualText, and these check we read them.
import { afterAll, describe, expect, it } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { render } from "../lib/render.js";
import { extractText } from "../lib/text.js";
import { atsCheck } from "../lib/ats.js";
import { compareContent, contentOf, readContent } from "../lib/compare.js";
import { parseResumeText } from "../lib/resume-file.js";
import { writeFileSync } from "node:fs";

const dir = mkdtempSync(join(tmpdir(), "shortlist-scripts-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const make = (language, { name, title, summary, company, role, bullet, skill, school }) =>
  parseResumeText(
    JSON.stringify({
      mode: "professional",
      info: { name, subtitle: title, userdesc: summary, email: "test@example.com" },
      experience: [{ postname: role, company, from: "2021", to: "Present", expdesc: bullet }],
      education: [{ school, course: title, from: "2015", to: "2019", ach: "" }],
      skills: [skill, "Python"],
      theme: { language },
    })
  ).resume;

const SAMPLES = {
  zh: make("en", { name: "王小明 亚马逊", title: "软件工程师", summary: "拥有八年高负载平台开发经验的软件工程师。", company: "北京科技有限公司", role: "高级软件工程师", bullet: "重建了服务四万客户的平台。\n把故障减少了百分之四十五。", skill: "日本語", school: "清华大学" }),
  ja: make("en", { name: "田中 美咲", title: "ソフトウェアエンジニア", summary: "高負荷プラットフォームの開発に八年の経験を持つエンジニアです。", company: "東京テック株式会社", role: "シニアエンジニア", bullet: "四万社の顧客向けの基盤を再構築しました。", skill: "データ基盤", school: "東京大学" }),
  hi: make("en", { name: "प्रिया शर्मा", title: "सॉफ़्टवेयर इंजीनियर", summary: "उच्च भार वाले प्लेटफ़ॉर्म में आठ वर्षों के अनुभव वाली इंजीनियर।", company: "भारत टेक्नोलॉजीज़", role: "वरिष्ठ सॉफ़्टवेयर इंजीनियर", bullet: "चालीस हज़ार ग्राहकों वाले प्लेटफ़ॉर्म का पुनर्निर्माण किया।", skill: "क्लाउड", school: "भारतीय प्रौद्योगिकी संस्थान" }),
  th: make("en", { name: "สมชาย ใจดี", title: "วิศวกรซอฟต์แวร์", summary: "วิศวกรซอฟต์แวร์ที่มีประสบการณ์แปดปีในแพลตฟอร์มขนาดใหญ่", company: "บริษัท ไทยเทค จำกัด", role: "วิศวกรอาวุโส", bullet: "นำการสร้างแพลตฟอร์มใหม่สำหรับลูกค้าสี่หมื่นราย", skill: "คลาวด์", school: "จุฬาลงกรณ์มหาวิทยาลัย" }),
  he: make("he", { name: "רחל אברהם בן דוד", title: "מהנדסת תוכנה", summary: "מהנדסת תוכנה עם שמונה שנות ניסיון בפלטפורמות עתירות עומס.", company: "חברת אור הטכנולוגיות", role: "מהנדסת בכירה", bullet: "הפחיתה תקלות ב־45% באמצעות ניטור.\nחסכה 30% מהעלויות.", skill: "ענן", school: "הטכניון" }),
};

describe.each(Object.entries(SAMPLES))("a %s resume printed and read back", (lang, resume) => {
  it("keeps its letters, passes ats-check and matches its own file", async () => {
    const pdf = join(dir, `${lang}.pdf`);
    await render(resume, { out: pdf, source: false });
    const text = (await extractText(pdf)).pages.join("\n");
    expect(text).not.toMatch(/[⺀-⿟\u0000]/); // no radicals, no empty glyphs
    expect(text).toContain(resume.info.name.replace(/\s+/g, " ").trim());
    const result = await atsCheck(resume);
    const failed = result.checks.filter((c) => c.status === "fail").map((c) => `${c.id}: ${c.detail}`);
    expect(failed).toEqual([]);
    const json = join(dir, `${lang}.json`);
    writeFileSync(json, JSON.stringify({ format: "shortlist", version: 1, name: "", resume }));
    const same = compareContent(await readContent(pdf), await readContent(json));
    expect(same.missing).toEqual([]);
    expect(same.newNumbers).toEqual([]);
  }, 120_000);
});

describe("Hebrew", () => {
  it("keeps the spaces in a name and a percentage the right way round", async () => {
    const pdf = join(dir, "he.pdf");
    const text = (await extractText(pdf)).pages.join("\n");
    expect(text.split("\n")[0]).toBe("רחל אברהם בן דוד");
    expect(text).toContain("45%");
    expect(text).not.toContain("%45");
  });
});

describe("a changed number is seen in the PDF's text too", () => {
  it("flags Devanagari digits changed in a copy", () => {
    const a = contentOf("बिक्री ४५ प्रतिशत बढ़ी है इस साल");
    const b = contentOf("बिक्री ९५ प्रतिशत बढ़ी है इस साल");
    expect(compareContent(a, b).newNumbers).toEqual(["95"]);
  });
});

describe("a machine without a font for the script", () => {
  it("says which letters printed as boxes", async () => {
    const { existsSync, mkdirSync } = await import("node:fs");
    const { spawnSync } = await import("node:child_process");
    const fontDirs = ["/usr/share/fonts/truetype/dejavu", "/usr/share/fonts/truetype/liberation"].filter(existsSync);
    if (!fontDirs.length) return; // no fonts to limit the machine to
    const conf = join(dir, "fonts.conf");
    mkdirSync(join(dir, "fc"), { recursive: true });
    writeFileSync(conf, `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig>${fontDirs.map((d) => `<dir>${d}</dir>`).join("")}<cachedir>${join(dir, "fc")}</cachedir></fontconfig>`);
    const file = join(dir, "zh-only.json");
    writeFileSync(file, JSON.stringify({ format: "shortlist", version: 1, resume: SAMPLES.zh }));
    const cli = new URL("../cli.js", import.meta.url).pathname;
    const run = spawnSync(process.execPath, [cli, "render", file, "--out", join(dir, "zh-boxes.pdf"), "--json"], { encoding: "utf8", env: { ...process.env, FONTCONFIG_FILE: conf }, timeout: 90_000 });
    const out = JSON.parse(run.stdout);
    expect(out.warnings?.[0]).toMatch(/no font for Chinese or Japanese/);
  }, 120_000);
});
