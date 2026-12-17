import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { changes, exportJsonResume, parseResumeText, ResumeFileError, validateFile } from "../lib/resume-file.js";

const seedPath = new URL("./fixtures/seed.json", import.meta.url).pathname;
const seed = JSON.parse(readFileSync(seedPath, "utf8"));

describe("parseResumeText", () => {
  it("reads a bare resume and normalises it", () => {
    const { resume, format, name } = parseResumeText(JSON.stringify(seed));
    expect(format).toBe("bare");
    expect(name).toBe("");
    expect(resume.info.name).toBe("Jane Doe");
    expect(resume.theme).toBeDefined(); // defaults filled in
  });

  it("reads a GleamCV backup, and the old format id", () => {
    for (const format of ["shortlist", "custom-resume-generator"]) {
      const parsed = parseResumeText(JSON.stringify({ format, version: 1, name: "Main", resume: seed }));
      expect(parsed.format).toBe("backup");
      expect(parsed.name).toBe("Main");
    }
  });

  it("reads a JSON Resume file, converted, and validates cleanly", () => {
    const file = { basics: { name: "Ana Costa", email: "ana@example.com" }, work: [{ name: "Fieldwise", position: "Data Engineer", startDate: "2021-03", highlights: ["Cut load time by 80%"] }] };
    const { resume, format, raw } = parseResumeText(JSON.stringify(file));
    expect(format).toBe("jsonresume");
    expect(resume.experience[0]).toMatchObject({ postname: "Data Engineer", company: "Fieldwise", from: "Mar 2021", to: "Present", expdesc: "Cut load time by 80%" });
    expect(changes(raw, resume)).toEqual([]);
  });

  it("exports a resume file as JSON Resume, and reads it back", async () => {
    const text = await exportJsonResume(seedPath);
    const data = JSON.parse(text);
    expect(data.basics.name).toBe("Jane Doe");
    expect(Array.isArray(data.work)).toBe(true);
    const back = parseResumeText(text);
    expect(back.format).toBe("jsonresume");
    expect(back.resume.info.name).toBe("Jane Doe");
    expect(back.resume.experience).toHaveLength(seed.experience.length);
  });

  it("explains what's wrong with a bad file", () => {
    expect(() => parseResumeText("{nope")).toThrow(ResumeFileError);
    expect(() => parseResumeText("{nope")).toThrow(/Not valid JSON/);
    expect(() => parseResumeText("[1,2]")).toThrow(/JSON object/);
    expect(() => parseResumeText("{}")).toThrow(/no resume content/);
    expect(() => parseResumeText(JSON.stringify({ format: "jsonresume", resume: seed }))).toThrow(/Unknown file format "jsonresume"/);
  });
});

describe("changes", () => {
  it("reports nothing for a clean file", () => {
    const { resume, raw } = parseResumeText(JSON.stringify(seed));
    expect(changes(raw, resume)).toEqual([]);
  });

  it("reports fields the app doesn't know, and values it rejects", () => {
    const raw = {
      ...seed,
      mode: "astronaut",
      basics: { name: "From JSON Resume" },
      skills: ["React", 42],
      experience: [{ ...seed.experience[0], salary: "lots" }],
    };
    const { resume } = parseResumeText(JSON.stringify(raw));
    const found = changes(raw, resume);
    expect(found).toContainEqual({ path: "mode", kind: "changed", from: "astronaut", to: "professional" });
    expect(found).toContainEqual({ path: "basics", kind: "dropped", from: { name: "From JSON Resume" } });
    expect(found).toContainEqual({ path: "experience[0].salary", kind: "dropped", from: "lots" });
    expect(found.some((c) => c.path.startsWith("skills["))).toBe(true);
  });
});

describe("a picture or colour from a site", () => {
  it("is reported as a change, so a file's author sees that the app clears it", () => {
    const raw = {
      ...seed,
      info: { ...seed.info, photourl: "https://tracker.example/p.png" },
      theme: { primary: "url(http://tracker.example/a.png)", secondary: "#123456" },
    };
    const { resume } = parseResumeText(JSON.stringify(raw));
    expect(resume.info.photourl).toBe("");
    const found = changes(raw, resume);
    expect(found).toContainEqual({ path: "info.photourl", kind: "changed", from: "https://tracker.example/p.png", to: "" });
    expect(found).toContainEqual(expect.objectContaining({ path: "theme.primary", kind: "changed", from: "url(http://tracker.example/a.png)" }));
    expect(found.some((c) => c.path === "theme.secondary")).toBe(false);
  });
});

describe("validateFile", () => {
  it("summarises a file on disk", async () => {
    const result = await validateFile(seedPath);
    expect(result).toMatchObject({ ok: true, format: "bare", person: "Jane Doe", mode: "professional", changes: [] });
  });

  it("says when the file doesn't exist", async () => {
    await expect(validateFile("/no/such/resume.json")).rejects.toThrow(/No such file/);
  });
});

describe("byte-order mark", () => {
  it("is ignored, as PowerShell and Notepad write one", async () => {
    const { parseResumeText } = await import("../lib/resume-file.js");
    expect(parseResumeText("\uFEFF" + JSON.stringify({ info: { name: "Ana" } })).resume.info.name).toBe("Ana");
  });
});

describe("changes on a file with many over-long fields", () => {
  it("shortens each quoted value, so the report stays small", () => {
    const fields = Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`f${i}`, "a\n".repeat(10000)]));
    const raw = { ...seed, experience: [{ postname: "Dev", ...fields }] };
    const { resume } = parseResumeText(JSON.stringify(raw));
    const found = changes(raw, resume);
    expect(found.length).toBeGreaterThan(0);
    expect(JSON.stringify(found).length).toBeLessThan(20000);
    expect(JSON.stringify(found)).toMatch(/characters/);
  });

  it("still quotes a short value in full", () => {
    const raw = { ...seed, info: { ...seed.info, userdesc: 5 } };
    const found = changes(raw, parseResumeText(JSON.stringify(raw)).resume);
    expect(found.find((c) => c.path === "info.userdesc")?.from).toBe(5);
  });
});
