import { describe, expect, it } from "vitest";
import { describeFormat, formatGuide, INFO_DESCRIPTIONS, LETTER_DESCRIPTIONS } from "../lib/format.js";
import { exampleText, EXAMPLE_MODES } from "../lib/examples.js";
import { changes, parseResumeText } from "../lib/resume-file.js";
import { emptyResume } from "../dist/model.js";

describe("the format guide", () => {
  const empty = emptyResume();

  it("describes every profile and letter field the model has, and no others", () => {
    expect(Object.keys(INFO_DESCRIPTIONS).sort()).toEqual(Object.keys(empty.info).sort());
    expect(Object.keys(LETTER_DESCRIPTIONS).sort()).toEqual(Object.keys(empty.letter).sort());
  });

  it("describes every entry field of every section", () => {
    const { sections } = describeFormat();
    for (const [id, entries] of Object.entries(empty)) {
      if (!Array.isArray(entries) || !entries.length || typeof entries[0] !== "object") continue;
      expect(Object.keys(sections[id].fields).sort(), id).toEqual(Object.keys(entries[0]).sort());
    }
  });

  it("describes every arrangement field the model has", () => {
    expect(Object.keys(describeFormat().arrangement.fields).sort()).toEqual(Object.keys(empty.sections).sort());
  });

  it("keeps sections.newPage when validating a file", () => {
    const raw = { info: { name: "Sam" }, sections: { newPage: ["education"] } };
    const { resume } = parseResumeText(JSON.stringify(raw));
    expect(resume.sections.newPage).toEqual(["education"]);
    expect(changes(raw, resume)).toEqual([]);
  });

  it("lists every theme option the model accepts", () => {
    const { theme } = describeFormat();
    for (const key of ["size", "spacing", "margins", "align", "photo", "language", "fontFamily"]) {
      expect(theme.options[key], key).toContain(empty.theme[key]);
    }
  });

  it("renders as Markdown with every section", () => {
    const md = formatGuide();
    for (const heading of ["## mode", "## info", "## Entry sections", "## Tag sections", "## custom", "## letter", "## theme"]) {
      expect(md).toContain(heading);
    }
    expect(md).toContain("`expdesc`: What you did; Each line becomes a bullet point.");
  });
});

describe.each(EXAMPLE_MODES)("the %s example", (mode) => {
  it("is a valid backup the app keeps exactly as written", async () => {
    const text = await exampleText(mode);
    const { resume, raw, format } = parseResumeText(text);
    expect(format).toBe("backup");
    expect(resume.mode).toBe(mode);
    expect(changes(raw, resume)).toEqual([]);
  });
});

describe("earlier roles at one company", () => {
  it("documents experience roles in the data and the guide", async () => {
    const { describeFormat, formatGuide } = await import("../lib/format.js");
    const roles = describeFormat().sections.experience.roles;
    expect(Object.keys(roles.fields)).toEqual(["postname", "from", "to", "expdesc"]);
    expect(roles.description).toMatch(/same company/);
    expect(formatGuide()).toMatch(/`roles`/);
  });
});

describe("validate with earlier roles", () => {
  it("keeps roles and reports only what it drops from them", () => {
    const text = JSON.stringify({ experience: [{ postname: "Lead", company: "Acme", roles: [{ postname: "Engineer", team: "x" }] }] });
    const { resume, raw } = parseResumeText(text);
    expect(resume.experience[0].roles[0].postname).toBe("Engineer");
    expect(changes(raw, resume).map((c) => c.path)).toEqual(["experience[0].roles[0].team"]);
  });
});

describe("right-to-left page languages", () => {
  it("accepts ar, he and fa and keeps them when validating a file", () => {
    expect(describeFormat().theme.options.language).toEqual(expect.arrayContaining(["ar", "he", "fa"]));
    for (const language of ["ar", "he", "fa"]) {
      const raw = { info: { name: "سارة" }, theme: { language } };
      const { resume } = parseResumeText(JSON.stringify(raw));
      expect(resume.theme.language).toBe(language);
    }
  });
});
