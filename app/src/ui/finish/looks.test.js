import { describe, expect, it } from "vitest";
import { LOOKS } from "../../looks";
import { newResume } from "../../resume/styles";
import { TEMPLATES } from "../../resume/templates";
import { FILTERS, allEntries, colourName, coloursOf, filterEntries, pairingsOf, surprise } from "./looks";

const resume = (mode = "professional", template) => {
  const r = newResume("a4", mode);
  if (template) r.theme = { ...r.theme, template };
  return r;
};

describe("the templates on offer", () => {
  it("are the new ones, the current one first", () => {
    const r = resume("professional", "route");
    const list = allEntries(r);
    expect(list[0].id).toBe("route");
    expect(list).toHaveLength(LOOKS.length);
  });

  it("include an old template only when the resume uses it", () => {
    expect(allEntries(resume()).every((e) => e.look)).toBe(true);
    const old = allEntries(resume("professional", "classic"));
    expect(old[0].id).toBe("classic");
    expect(old[0].look).toBeNull();
    expect(old).toHaveLength(LOOKS.length + 1);
    // "auto" follows the mode into an old template
    const auto = resume();
    auto.theme = { ...auto.theme, template: "auto" };
    expect(allEntries(auto)[0].look).toBeNull();
  });

  it("filter by tier, columns and photo, and keep the current one first", () => {
    const r = resume("professional", "quiet");
    for (const tier of ["safe", "middle", "daring"]) {
      const rest = filterEntries(r, tier).slice(1);
      expect(rest.every((e) => e.tier === tier)).toBe(true);
    }
    expect(filterEntries(r, "columns").slice(1).every((e) => e.columns)).toBe(true);
    expect(filterEntries(r, "photo").slice(1).length).toBeGreaterThan(0);
    expect(filterEntries(r, "all")).toHaveLength(LOOKS.length);
    expect(filterEntries(r, "daring")[0].id).toBe("quiet");
    expect(FILTERS.map((f) => f.id)).toContain("foryou");
  });

  it("offer different templates to different audiences", () => {
    const ids = (mode) => filterEntries(resume(mode, "quiet"), "foryou").map((e) => e.id).join();
    expect(ids("student")).not.toBe(ids("developer"));
  });
});

describe("colours and fonts", () => {
  it("are the template's six colours and three pairings, with plain names", () => {
    const [entry] = allEntries(resume("professional", "band"));
    const colours = coloursOf(entry, resume());
    expect(colours).toHaveLength(6);
    expect(new Set(colours.map((c) => c.name)).size).toBe(6);
    expect(pairingsOf(entry)).toHaveLength(3);
    expect(new Set(pairingsOf(entry).map((p) => p.value)).size).toBe(3);
  });

  it("gives the colours of each look names a screen reader can tell apart", () => {
    for (const entry of allEntries(resume())) {
      const names = coloursOf(entry, resume()).map((c) => c.name);
      expect(new Set(names).size, `${entry.id}: ${names}`).toBe(names.length);
      expect(names.every((n) => !/\d$/.test(n)), `${entry.id}: ${names}`).toBe(true);
    }
  });

  it("name colours", () => {
    expect(colourName("#00437f")).toBe("Blue");
    expect(colourName("#343843")).toMatch(/charcoal|grey|dark/i);
    expect(colourName("not a colour")).toBe("Colour");
  });
});

describe("Surprise me", () => {
  it("deals the same first idea all day and a new one each press, never the current one", () => {
    const r = resume("professional", "quiet");
    const a = surprise({ resume: r, round: 0, today: "2026-12-16" });
    expect(surprise({ resume: r, round: 0, today: "2026-12-16" })).toEqual(a);
    expect(a.template).not.toBe("quiet");
    expect(TEMPLATES[a.template].legacy).toBe(false);
    expect(surprise({ resume: r, round: 1, today: "2026-12-16" }).template).not.toBe(undefined);
  });
});
