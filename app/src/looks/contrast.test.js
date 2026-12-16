import { describe, expect, it } from "vitest";
import { contrastChecks, contrastProblems, contrastReport, mix, ratio } from "./contrast";
import { LOOKS } from "./index";

describe("contrast helpers", () => {
  it("mixes like color-mix in srgb", () => {
    expect(mix("#000000", 50, "#ffffff")).toBe("#808080");
    expect(mix("#34678c", 100, "#ffffff")).toBe("#34678c");
    expect(mix("#34678c", 0, "#ffffff")).toBe("#ffffff");
  });

  it("gives the WCAG ratio", () => {
    expect(ratio("#000000", "#ffffff")).toBeCloseTo(21, 0);
    expect(ratio("#ffffff", "#ffffff")).toBe(1);
    expect(ratio("#767676", "#ffffff")).toBeGreaterThan(4.5);
  });
});

describe("checks follow the parts a template uses", () => {
  const base = { head: "plain", body: "one", section: "plain", tags: "run" };
  const labels = (look) => contrastChecks(look, ["#1f4e79", "#c0392b"]).map((c) => c[0]);

  it("always checks the colours on paper", () => {
    expect(labels(base)).toEqual(["primary on paper", "accent on paper", "grey text on paper"]);
  });

  it("adds the tint, band and tab checks only when those parts are used", () => {
    expect(labels({ ...base, head: "tint" })).toContain("primary on the tint");
    expect(labels({ ...base, body: "tint" })).toContain("primary on the tint");
    expect(labels({ ...base, head: "band" })).toContain("white on the band");
    expect(labels({ ...base, section: "tab" })).toContain("white on the tab");
    expect(labels({ ...base, tags: "tinted" })).toContain("ink on the tag tile");
  });

  it("names a colour that falls short", () => {
    const look = { ...base, section: "tab", colours: [["#9aa5b1", "#c0392b"]] };
    expect(contrastProblems(look).join()).toMatch(/colour 1.*white on the tab is \d\.\d:1, under 4.5:1/);
  });
});

describe("every template's colours", () => {
  it.each(LOOKS.map((l) => [l.id, l]))("%s passes on paper, tint, band and tab", (_id, look) => {
    expect(contrastProblems(look)).toEqual([]);
    expect(contrastReport(look).every((r) => r.ok)).toBe(true);
  });
});
