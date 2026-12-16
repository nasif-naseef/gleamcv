import { describe, expect, it } from "vitest";
import { emptyResume } from "../resume/model";
import { applyFit, fitSteps, fitToPage } from "./fit";

const resume = (theme = {}) => {
  const r = emptyResume();
  r.theme = { ...r.theme, ...theme };
  return r;
};
const quiet = (theme) => resume({ template: "quiet", ...theme });
// A fake preview: the page count that goes with each setting.
const counting = (table) => (r) => table(r.theme);

describe("the changes to try", () => {
  it("go spacing, then margins, then size, each one including the one before", () => {
    expect(fitSteps(quiet({ size: "large", spacing: "relaxed", margins: "wide" }))).toEqual([
      { spacing: "normal" },
      { spacing: "compact" },
      { spacing: "compact", margins: "normal" },
      { spacing: "compact", margins: "narrow" },
      { spacing: "compact", margins: "narrow", size: "medium" },
      { spacing: "compact", margins: "narrow", size: "small" },
    ]);
  });

  it("start from what is set", () => {
    expect(fitSteps(quiet({ spacing: "compact", margins: "narrow" }))).toEqual([{ size: "small" }]);
    expect(fitSteps(resume({ template: "band", spacing: "compact", margins: "narrow" }))).toEqual([]);
    expect(fitSteps(quiet({ spacing: "compact" })).at(0)).toEqual({ margins: "narrow" });
  });

  it("only shrink the text when it stays at 9.5pt or more", () => {
    // Masthead's text is 13.8px, so its small size is 9.6pt; Band's 13.4px would give 9.3pt.
    const small = (template) => fitSteps(resume({ template, spacing: "compact", margins: "narrow" })).some((s) => s.size === "small");
    expect(small("masthead")).toBe(true);
    expect(small("quiet")).toBe(true);
    expect(small("band")).toBe(false);
  });

  it("never shrink the text of an older template", () => {
    expect(fitSteps(resume({ template: "classic" })).some((s) => s.size)).toBe(false);
  });
});

describe("fitToPage", () => {
  it("finds the mildest change that drops a page", async () => {
    const measure = counting((t) => (t.margins === "narrow" ? 1 : t.spacing === "compact" ? 2 : 2));
    expect(await fitToPage(quiet(), measure)).toEqual({ spacing: "compact", margins: "narrow" });
    expect(await fitToPage(quiet(), counting((t) => (t.spacing === "compact" ? 1 : 2)))).toEqual({ spacing: "compact" });
  });

  it("takes a long resume down one page, not necessarily to one", async () => {
    const measure = counting((t) => (t.spacing === "compact" ? 3 : 4));
    expect(await fitToPage(quiet(), measure)).toEqual({ spacing: "compact" });
  });

  it("returns null when it is one page already or nothing allowed is enough", async () => {
    expect(await fitToPage(quiet(), counting(() => 1))).toBeNull();
    expect(await fitToPage(quiet(), counting(() => 3))).toBeNull();
  });

  it("applies as a theme change", () => {
    const r = quiet();
    expect(applyFit(r, { spacing: "compact" }).theme).toEqual({ ...r.theme, spacing: "compact" });
  });
});
