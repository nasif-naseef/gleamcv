// Real browser, real counts: these need dist/ and a Chromium (see render.test.js).
import { afterAll, describe, expect, it } from "vitest";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fit, fitFile, normPages } from "../lib/fit.js";
import { pages, render } from "../lib/render.js";
import { parseResumeText } from "../lib/resume-file.js";

const dir = mkdtempSync(join(tmpdir(), "gleamcv-fit-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));
const example = (mode) => JSON.parse(readFileSync(new URL(`../examples/${mode}.json`, import.meta.url), "utf8"));

// The professional example with enough extra roles to spill onto a second page.
function longer(extra) {
  const file = example("professional");
  const job = file.resume.experience[0];
  file.resume.experience = [...file.resume.experience, ...Array.from({ length: extra }, (_, i) => ({ ...job, company: `Extra ${i}` }))];
  return file;
}
const resumeOf = (file) => parseResumeText(JSON.stringify(file)).resume;

describe("fit", () => {
  it("counts on the paper asked for, and returns it with the options to write", async () => {
    const seen = [];
    const answers = [3, 2];
    const result = await fit(
      { mode: "professional", theme: { paper: "a4", spacing: "normal", margins: "normal", size: "medium" } },
      { pages: 2, paper: "letter", count: async (r) => (seen.push(r.theme.paper), { pages: answers.shift() }) }
    );
    expect(seen).toEqual(["letter", "letter"]);
    expect(result).toMatchObject({ fits: true, theme: { paper: "letter", spacing: "compact" } });
    const same = await fit({ mode: "professional", theme: { paper: "letter" } }, { pages: 2, paper: "letter", count: async () => ({ pages: 1 }) });
    expect(same.theme).toEqual({});
  });

  it("changes nothing when the resume already fits", async () => {
    const result = await fit(resumeOf(example("professional")), { pages: 2 });
    expect(result).toMatchObject({ fits: true, steps: [], theme: {} });
  });

  it("uses the mode's norm by default: one page for students, two for the rest", () => {
    expect(normPages({ mode: "student" })).toBe(1);
    expect(normPages({ mode: "professional" })).toBe(2);
  });

  it("tightens one notch at a time, in order, and stops at the first fit", async () => {
    // Fake counts: fits on the third notch (spacing normal, spacing compact, margins normal).
    const seen = [];
    const answers = [3, 3, 3, 2];
    const result = await fit(
      { mode: "professional", theme: { spacing: "relaxed", margins: "wide", size: "large" } },
      { pages: 2, count: async (r) => (seen.push(r.theme), { pages: answers.shift() }) }
    );
    expect(result.steps.map((s) => `${s.option}:${s.to}`)).toEqual(["spacing:normal", "spacing:compact", "margins:normal"]);
    expect(result).toMatchObject({ fits: true, pages: 2, theme: { spacing: "compact", margins: "normal" } });
    expect(seen[3]).toMatchObject({ spacing: "compact", margins: "normal", size: "large" });
  });

  it("takes the same steps as the editor's fit to page: an older template's text is never shrunk", async () => {
    // The editor never offers the small text size where a template's body would print under 9.5pt
    // (app/src/looks/fit.js). The command line and the AI's fit tool used to go there anyway.
    const result = await fit({ mode: "professional", theme: { template: "classic" } }, { pages: 1, count: async () => ({ pages: 3 }) });
    expect(result.fits).toBe(false);
    expect(result.steps.map((s) => s.option)).not.toContain("size");
    const quiet = await fit({ mode: "professional", theme: { template: "quiet" } }, { pages: 1, count: async () => ({ pages: 3 }) });
    expect(quiet.steps.map((s) => `${s.option}:${s.to}`)).toEqual(["spacing:compact", "margins:narrow", "size:small"]);
  });

  it("changes nothing when even the tightest settings don't fit, and says how far it got", async () => {
    const result = await fit({ mode: "professional", theme: { template: "quiet", spacing: "normal", margins: "normal", size: "medium" } }, { pages: 1, count: async () => ({ pages: 3 }) });
    expect(result).toMatchObject({ fits: false, pages: 3, theme: {} });
    expect(result.steps.map((s) => s.option)).toEqual(["spacing", "margins", "size"]);
  });

  it("fits a real long resume, and the printed PDF agrees with the count", async () => {
    const resume = resumeOf(longer(8));
    expect((await pages(resume)).pages).toBe(3);
    const result = await fit(resume, { pages: 2 });
    expect(result).toMatchObject({ fits: true, pages: 2 });
    expect(result.steps.length).toBeGreaterThan(0);
    const printed = await render({ ...resume, theme: { ...resume.theme, ...result.theme } }, { out: join(dir, "fit.pdf") });
    expect(printed).toMatchObject({ match: true, pages: 2 });
  }, 120_000);

  it("writes only the page options into the file, and nothing unless it fits", async () => {
    const file = longer(8);
    const src = join(dir, "long.json");
    writeFileSync(src, JSON.stringify(file));
    const out = join(dir, "fitted.json");
    const result = await fitFile(src, { pages: 2, out });
    expect(result).toMatchObject({ fits: true, out });
    const written = JSON.parse(readFileSync(out, "utf8"));
    expect(written.format).toBe("shortlist"); // still a backup
    expect(written.resume.experience).toEqual(file.resume.experience); // no words touched
    expect(written.resume.theme.spacing).toBe("compact");

    const none = await fitFile(src, { pages: 1, out: join(dir, "never.json") });
    expect(none.fits).toBe(false);
    expect(() => readFileSync(join(dir, "never.json"))).toThrow();
  }, 180_000);

  it("writes a file that reads back with the look it was measured in", async () => {
    // A file an agent wrote names a template and no style of its own, so it wears the template's
    // look. Writing only the tightened options must not take that look (colours, font) away.
    const looks = [
      { mode: "professional", info: { name: "Ada" }, theme: { template: "classic" } },
      // Template changed by hand: the file's style belongs to another template.
      { mode: "professional", info: { name: "Ada" }, theme: { template: "classic", styledFor: "timetable", spacing: "normal" } },
    ];
    for (const [i, raw] of looks.entries()) {
      const src = join(dir, `look-${i}.json`);
      writeFileSync(src, JSON.stringify(raw));
      const measured = [];
      const count = async (r) => (measured.push(r.theme), { pages: measured.length === 1 ? 2 : 1 });
      const result = await fitFile(src, { pages: 1, out: src, count });
      expect(result.fits).toBe(true);
      const back = parseResumeText(readFileSync(src, "utf8")).resume.theme;
      const last = measured.at(-1);
      for (const k of ["template", "primary", "secondary", "fontFamily", "size", "spacing", "margins", "align", "paper"]) expect([i, k, back[k]]).toEqual([i, k, last[k]]);
    }
  });
});
