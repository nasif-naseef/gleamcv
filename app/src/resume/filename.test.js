import { describe, expect, it } from "vitest";
import { fileSlug } from "./filename";
import { backupFile, jsonResumeFile, plainTextFile, wordSource } from "./library";
import { normalizeResume } from "./model";

const names = ["Jürgen Weiß", "Éloïse Lefèvre-Œuvrard", "山田 太郎", "김민수", "สมชาย ใจดี", "राहुल शर्मा", "محمد علي", "דנה כהן", "Иван Петров", "Γιώργος Παπαδόπουλος", "Maya Okafor"];

describe("file names", () => {
  it("keep the person's name in any script", () => {
    expect(fileSlug("Jürgen Weiß")).toBe("jürgen-weiß");
    expect(fileSlug("山田 太郎")).toBe("山田-太郎");
    expect(fileSlug("राहुल शर्मा")).toBe("राहुल-शर्मा"); // marks stay, so the letters are not broken
    expect(fileSlug("Maya  Okafor!")).toBe("maya-okafor");
  });
  it("fall back to resume, and stay short", () => {
    expect(fileSlug("")).toBe("resume");
    expect(fileSlug("!!!")).toBe("resume");
    expect(fileSlug("a".repeat(300)).length).toBeLessThanOrEqual(80);
  });
  it("differ for different people, in every script", () => {
    const slugs = names.map((n) => fileSlug(n));
    expect(new Set(slugs).size).toBe(names.length);
    expect(slugs.every((s) => s !== "resume")).toBe(true);
  });
  it("name every download the same way", () => {
    for (const name of names) {
      const resume = normalizeResume({ info: { name } });
      const slug = fileSlug(name);
      expect(backupFile("x", "", window.localStorage, resume).filename).toBe(`${slug}.json`);
      expect(jsonResumeFile("x", "", window.localStorage, resume).filename).toBe(`${slug}.jsonresume.json`);
      expect(plainTextFile("x", "", window.localStorage, resume).filename).toBe(`${slug}.txt`);
      expect(wordSource("x", "", window.localStorage, resume).filename).toBe(`${slug}.docx`);
    }
  });
});
