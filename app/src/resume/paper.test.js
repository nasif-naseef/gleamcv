import { describe, expect, it, beforeEach, vi, afterEach } from "vitest";
import { PAPERS, paperFor, localePaper, pageStyle } from "./paper";
import { PAGE_OPTIONS, emptyResume, normalizeResume, loadResume, saveResume, STORAGE_KEY } from "./model";
import { backupFile, createResume, importResume, keyFor, loadIndex, parseBackup, MAIN_ID } from "./library";

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe("paper size", () => {
  it("is a page option, A4 first so old saves keep A4", () => {
    expect(PAGE_OPTIONS.paper).toEqual(["a4", "letter"]);
    expect(emptyResume().theme.paper).toBe("a4");
    const old = emptyResume();
    delete old.theme.paper;
    expect(normalizeResume(old).theme.paper).toBe("a4");
    expect(normalizeResume({ ...old, theme: { ...old.theme, paper: "legal" } }).theme.paper).toBe("a4");
    expect(normalizeResume({ ...old, theme: { ...old.theme, paper: "letter" } }).theme.paper).toBe("letter");
  });

  it("has the real sizes at 96 px per inch", () => {
    expect(PAPERS.a4).toMatchObject({ width: 794, css: "A4" });
    expect(PAPERS.a4.height).toBeCloseTo(1122.52, 1);
    expect(PAPERS.letter).toMatchObject({ width: 816, height: 1056, css: "letter" });
    expect(paperFor({ theme: { paper: "letter" } })).toBe(PAPERS.letter);
    expect(paperFor({ theme: {} })).toBe(PAPERS.a4);
  });

  it("picks Letter for the regions that use it", () => {
    expect(localePaper(["en-US"])).toBe("letter");
    expect(localePaper(["fr-CA"])).toBe("letter");
    expect(localePaper(["es-MX"])).toBe("letter");
    expect(localePaper(["en-GB"])).toBe("a4");
    expect(localePaper(["en"])).toBe("a4");
    expect(localePaper(["de-DE", "en-US"])).toBe("a4"); // the first language decides
    expect(localePaper([])).toBe("a4");
    expect(localePaper(undefined)).toBe("a4");
  });

  it("prints with the matching @page size", () => {
    expect(pageStyle("a4")).toContain("size: A4;");
    expect(pageStyle("letter")).toContain("size: letter;");
    expect(pageStyle("letter")).toContain("margin: 12mm 0;");
  });

  it("starts new resumes on the browser's paper, but never changes a saved one", () => {
    vi.stubGlobal("navigator", { ...navigator, languages: ["en-US"], language: "en-US" });
    expect(loadResume(localStorage).theme.paper).toBe("letter"); // first run
    const saved = emptyResume();
    saveResume(saved, localStorage, STORAGE_KEY);
    expect(loadResume(localStorage).theme.paper).toBe("a4");
    const index = createResume(loadIndex(localStorage), {}, localStorage);
    expect(loadResume(localStorage, keyFor(index.active)).theme.paper).toBe("letter");
  });

  it("round-trips through a backup file", () => {
    const r = emptyResume();
    r.theme.paper = "letter";
    r.info.name = "Ada";
    saveResume(r, localStorage, STORAGE_KEY);
    const { text } = backupFile(MAIN_ID, "x", localStorage);
    const next = importResume(loadIndex(localStorage), parseBackup(text), localStorage);
    expect(loadResume(localStorage, keyFor(next.active)).theme.paper).toBe("letter");
  });
});
