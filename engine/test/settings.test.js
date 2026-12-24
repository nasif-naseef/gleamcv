// Page settings as the AI's set_page_settings tool and the library change them. No browser.
import { afterAll, describe, expect, it } from "vitest";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setSettings, setSettingsFile, settingsGuide } from "../lib/settings.js";
import { parseResumeText } from "../lib/resume-file.js";

const dir = mkdtempSync(join(tmpdir(), "gleamcv-settings-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));
const resumeOf = (theme) => parseResumeText(JSON.stringify({ mode: "professional", info: { name: "Ada" }, theme })).resume;

describe("page settings", () => {
  it("changes the settings asked for, and lists only what moved", () => {
    const { changed, resume } = setSettings(resumeOf({ template: "quiet" }), { spacing: "compact", paper: "letter", margins: resumeOf({ template: "quiet" }).theme.margins });
    expect(changed).toEqual({ spacing: "compact", paper: "letter" });
    expect(resume.theme).toMatchObject({ spacing: "compact", paper: "letter", template: "quiet" });
  });

  it("refuses a setting or a value the editor doesn't have, and says what is allowed", () => {
    expect(() => setSettings(resumeOf({}), { colour: "red" })).toThrow(/not a page setting.*size, spacing, margins, align, photo, paper/);
    expect(() => setSettings(resumeOf({}), { spacing: "tiny" })).toThrow(/spacing can't be "tiny". Use compact, normal, relaxed/);
  });

  it("offers the small text size only where the Look screen does", () => {
    // Older templates keep all three sizes; a new one whose small size would print under 9.5pt can't.
    expect(setSettings(resumeOf({ template: "classic" }), { size: "small" }).changed).toEqual({ size: "small" });
    expect(setSettings(resumeOf({ template: "quiet" }), { size: "small" }).changed).toEqual({ size: "small" });
    expect(() => setSettings(resumeOf({ template: "hallmark" }), { size: "small" })).toThrow(/under 9.5pt/);
  });

  it("writes into the file and keeps its look and everything else", async () => {
    const path = join(dir, "cv.json");
    writeFileSync(path, JSON.stringify({ format: "shortlist", version: 1, name: "Ada", resume: { mode: "professional", info: { name: "Ada" }, theme: { template: "classic" }, extra: 1 } }));
    const before = parseResumeText(readFileSync(path, "utf8")).resume.theme;
    const result = await setSettingsFile(path, { margins: "narrow" });
    expect(result.changed).toEqual({ margins: "narrow" });
    const file = JSON.parse(readFileSync(path, "utf8"));
    expect(file.resume.extra).toBe(1);
    const after = parseResumeText(readFileSync(path, "utf8")).resume.theme;
    expect(after).toMatchObject({ margins: "narrow", primary: before.primary, fontFamily: before.fontFamily, template: "classic" });
    expect((await setSettingsFile(path, { margins: "narrow" })).changed).toEqual({});
  });

  it("describes every setting and value for the tool", () => {
    const guide = settingsGuide();
    for (const word of ["size", "spacing", "compact (tight)", "relaxed (roomy)", "margins", "align", "photo", "hidden (off)", "paper", "letter (us letter)"]) expect(guide).toContain(word);
  });
});
