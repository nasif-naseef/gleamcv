import { describe, expect, it } from "vitest";
import { MODE_IDS } from "./modes";
import { MODE_TEMPLATES, TEMPLATES, TEMPLATE_IDS, getTemplate, inSideColumn } from "./templates";
import { PAGE_OPTIONS, normalizeResume } from "./model";

describe("templates", () => {
  it("every template has a label, a summary and a known layout", () => {
    for (const id of TEMPLATE_IDS) {
      const t = TEMPLATES[id];
      expect(t.id).toBe(id);
      expect(t.label).toBeTruthy();
      expect(t.summary).toBeTruthy();
      expect(["single", "two-column"]).toContain(t.layout);
      if (t.layout === "two-column") expect(t.side.length).toBeGreaterThan(0);
    }
  });

  it("each mode recommends a few templates, the first being its default", () => {
    for (const mode of MODE_IDS) {
      expect(MODE_TEMPLATES[mode].length).toBeGreaterThanOrEqual(2);
      for (const id of MODE_TEMPLATES[mode]) expect(TEMPLATE_IDS).toContain(id);
    }
    // The three original looks stay each mode's default, so old resumes print as before.
    expect(MODE_TEMPLATES.student[0]).toBe("card");
    expect(MODE_TEMPLATES.professional[0]).toBe("rail");
    expect(MODE_TEMPLATES.developer[0]).toBe("columns");
  });

  it("'auto' follows the mode; a chosen template works with any mode", () => {
    expect(getTemplate({ mode: "developer", theme: { template: "auto" } }).id).toBe("columns");
    expect(getTemplate({ mode: "student", theme: {} }).id).toBe("card");
    expect(getTemplate({ mode: "student", theme: { template: "columns" } }).id).toBe("columns");
    expect(getTemplate({ mode: "nope", theme: { template: "nope" } }).id).toBe("rail");
  });

  it("only a two-column template has a side column", () => {
    expect(inSideColumn(TEMPLATES.columns, "skills")).toBe(true);
    expect(inSideColumn(TEMPLATES.columns, "experience")).toBe(false);
    expect(inSideColumn(TEMPLATES.rail, "skills")).toBe(false);
    expect(inSideColumn(TEMPLATES.steno, "skills")).toBe(true);
    expect(inSideColumn(TEMPLATES.timetable, "skills")).toBe(false);
  });

  it("offers the four looks picked from the concept seed, each recommended somewhere", () => {
    for (const id of ["timetable", "label", "steno", "classic"]) {
      expect(TEMPLATE_IDS).toContain(id);
      expect(Object.values(MODE_TEMPLATES).some((list) => list.includes(id))).toBe(true);
    }
    expect(getTemplate({ mode: "student", theme: { template: "steno" } }).layout).toBe("two-column");
  });

  it("offers the five looks redrawn from openly licensed designs, each recommended and credited", async () => {
    const credits = (await import("../../../docs/templates-credits.md?raw")).default;
    for (const id of ["banner", "ledger", "boxed", "accent", "sidebar"]) {
      expect(TEMPLATE_IDS).toContain(id);
      expect(Object.values(MODE_TEMPLATES).some((list) => list.includes(id))).toBe(true);
      expect(credits).toContain(`(\`${id}\`)`);
    }
    expect(inSideColumn(TEMPLATES.sidebar, "skills")).toBe(true);
    expect(inSideColumn(TEMPLATES.banner, "skills")).toBe(false);
  });

  it("every mode's recommendations are real templates, without repeats", () => {
    for (const list of Object.values(MODE_TEMPLATES)) {
      expect(new Set(list).size).toBe(list.length);
      for (const id of list) expect(TEMPLATES[id]).toBeDefined();
    }
  });

  it("the model allows exactly 'auto' and the template ids, and defaults to 'auto'", () => {
    expect(PAGE_OPTIONS.template).toEqual(["auto", ...TEMPLATE_IDS]);
    expect(normalizeResume({}).theme.template).toBe("auto");
    expect(normalizeResume({ theme: { template: "card" } }).theme.template).toBe("card");
    expect(normalizeResume({ theme: { template: "fancy" } }).theme.template).toBe("auto");
  });
});
