import { describe, expect, it } from "vitest";
import { hasOwnText, headOf, languageHead, present } from "./entries";
import { strings } from "./i18n";

describe("which cards print", () => {
  it("keeps a card that holds any text and skips one that is empty everywhere", () => {
    const blank = { postname: "", company: "", from: "", to: "", expdesc: "" };
    expect(present([blank, { ...blank, company: "Acme" }, { ...blank, from: "2020" }, { ...blank, postname: "  " }])).toEqual([
      { ...blank, company: "Acme" },
      { ...blank, from: "2020" },
    ]);
    expect(present(undefined)).toEqual([]);
  });

  it("counts an experience entry by its own fields, not by its earlier roles", () => {
    const own = { postname: "", company: "", expdesc: "", roles: [{ postname: "Junior" }] };
    expect(hasOwnText(own)).toBe(false);
    expect(hasOwnText({ ...own, company: "Acme" })).toBe(true);
  });
});

describe("how a card is headed", () => {
  it("uses the title, with the line under it", () => {
    expect(headOf({ postname: "Lead", company: "Acme" }, "experience")).toEqual({ title: "Lead", org: "Acme" });
  });

  it("uses the line under the title when the title is empty, and does not print it twice", () => {
    expect(headOf({ postname: " ", company: "Acme" }, "experience")).toEqual({ title: "Acme", org: "" });
    expect(headOf({ school: "", course: "Maths" }, "education")).toEqual({ title: "Maths", org: "" });
    expect(headOf({ title: "", subtitle: "Journal" }, "custom-pubs")).toEqual({ title: "Journal", org: "" });
  });

  it("has nothing to promote for a project with no name", () => {
    expect(headOf({ name: "", tech: "Brass" }, "projects")).toEqual({ title: "", org: "" });
  });

  it("heads a language by its level when it has no name", () => {
    const t = strings("en");
    expect(languageHead({ name: "French", level: "Fluent" }, t).title).toBe("French");
    expect(languageHead({ name: "", level: "Fluent" }, t)).toEqual({ title: t.level("Fluent"), org: "" });
  });
});
