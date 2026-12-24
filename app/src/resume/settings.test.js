import { describe, expect, it } from "vitest";
import { FIT_ORDER, PAGE_SETTINGS, choices } from "./settings";
import { PAGE_OPTIONS } from "./model";

describe("page settings", () => {
  it("are what the resume model allows, default first", () => {
    for (const [key, setting] of Object.entries(PAGE_SETTINGS)) expect(PAGE_OPTIONS[key]).toEqual(setting.values);
  });

  it("give every value a label and a place on the Look screen", () => {
    for (const setting of Object.values(PAGE_SETTINGS)) {
      expect([...setting.shown].sort()).toEqual([...setting.values].sort());
      for (const value of setting.values) expect(setting.labels[value]).toBeTruthy();
    }
  });

  it("let fit to page tighten only real values, every one of them", () => {
    for (const key of FIT_ORDER) expect([...PAGE_SETTINGS[key].tighten].sort()).toEqual([...PAGE_SETTINGS[key].values].sort());
  });

  it("are listed for the Look screen in its order, and can leave values out", () => {
    expect(choices("spacing")).toEqual([
      { value: "compact", label: "Tight" },
      { value: "normal", label: "Normal" },
      { value: "relaxed", label: "Roomy" },
    ]);
    expect(choices("size", (v) => v !== "small").map((c) => c.value)).toEqual(["medium", "large"]);
  });
});
