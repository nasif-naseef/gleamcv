import { describe, expect, it } from "vitest";
import { MINIMUM, worstContrastOnWhite } from "./contrast";
import { FONT_OPTIONS } from "./model";
import { LAYOUT_IDS, TEMPLATES, TEMPLATE_IDS } from "./templates";
import { WORLDS } from "./worlds";
import { templateStyle } from "./styles";

const FONTS = FONT_OPTIONS.map((f) => f.value);

describe("worlds", () => {
  it("adds over a hundred looks to the twelve layouts, each with its own id and name", () => {
    expect(LAYOUT_IDS).toHaveLength(12);
    expect(TEMPLATE_IDS.length).toBeGreaterThan(100);
    expect(new Set(TEMPLATE_IDS).size).toBe(TEMPLATE_IDS.length);
    const names = Object.values(TEMPLATES).map((t) => t.label);
    expect(new Set(names).size).toBe(names.length);
  });

  it("puts every world on a layout, with its layout's columns", () => {
    for (const w of WORLDS) {
      expect(LAYOUT_IDS).toContain(w.base);
      expect(TEMPLATES[w.id].layout).toBe(TEMPLATES[w.base].layout);
      expect(TEMPLATES[w.id].side ?? null).toEqual(TEMPLATES[w.base].side ?? null);
    }
    for (const id of LAYOUT_IDS) expect(TEMPLATES[id].base).toBe(id);
  });

  it("keeps every world readable on the white page, also for colour-blind readers", () => {
    for (const w of WORLDS) {
      const style = templateStyle(w.id);
      expect(worstContrastOnWhite(style.primary), `${w.id} text`).toBeGreaterThanOrEqual(MINIMUM.primary);
      expect(worstContrastOnWhite(style.secondary), `${w.id} accent`).toBeGreaterThanOrEqual(MINIMUM.secondary);
    }
  });

  it("uses only bundled fonts, and says in one sentence what each looks like", () => {
    for (const w of WORLDS) {
      expect(FONTS).toContain(w.style.fontFamily);
      if (w.head) expect(FONTS).toContain(w.head);
      expect(w.summary).toMatch(/^[A-Z].{20,100}\.$/);
    }
  });

  it("gives a world its own colours, marked as no palette", () => {
    const style = templateStyle("ferry-timetable");
    expect(style.primary).toBe("#0b3d5c");
    expect(style.activeIndex).toBe(-1);
  });
});
