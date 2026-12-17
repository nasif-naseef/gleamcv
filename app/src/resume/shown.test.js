import { describe, expect, it } from "vitest";
import { normalizeResume } from "./model";
import { shownResume } from "./shown";

const full = () => {
  const r = normalizeResume({
    info: { name: "Jane Doe", email: "jane@example.com", userdesc: "Summary line", photourl: "data:image/png;base64,AAAA" },
    experience: [{ postname: "Engineer", company: "Acme", expdesc: "Built things" }],
    references: [{ name: "Ref Person", relation: "call me" }],
    volunteering: [{ role: "Food bank", org: "Helper" }],
    skills: ["Go"],
    interests: ["Chess"],
    custom: [
      { id: "custom-a", title: "Awards", entries: [{ title: "Prize A" }] },
      { id: "custom-b", title: "Secret", entries: [{ title: "Prize B" }] },
    ],
    sections: { hidden: ["references", "custom-b", "interests"], added: ["references"], order: null, newPage: [] },
    letter: { body: "I want 170k", company: "Other Inc" },
  });
  r.sections.added = ["references", "interests"]; // volunteering has text but was never switched on
  return r;
};
const text = (r) => JSON.stringify(r);

describe("shownResume", () => {
  it("keeps only what the printed resume shows", () => {
    const shown = shownResume(full(), "resume");
    const t = text(shown);
    expect(t).toContain("Built things");
    expect(t).toContain("Prize A");
    expect(t).toContain("Go");
    for (const gone of ["call me", "Prize B", "Chess", "170k", "Other Inc", "Food bank"]) expect(t).not.toContain(gone);
  });

  it("leaves a hidden photo out and keeps a shown one", () => {
    expect(shownResume(full(), "resume").info.photourl).toContain("data:image");
    const hidden = full();
    hidden.theme.photo = "hidden";
    expect(shownResume(hidden, "resume").info.photourl).toBe("");
  });

  it("keeps the letter and the name and contacts, and no resume text, for the letter", () => {
    const shown = shownResume(full(), "letter");
    const t = text(shown);
    expect(t).toContain("170k");
    expect(t).toContain("jane@example.com");
    for (const gone of ["Built things", "Prize A", "Go\"", "Summary line", "data:image"]) expect(t).not.toContain(gone);
  });

  it("does not change the resume it is given, and its result is a valid resume", () => {
    const r = full();
    const before = text(r);
    const shown = shownResume(r, "resume");
    expect(text(r)).toBe(before);
    expect(normalizeResume(shown).experience[0].expdesc).toBe("Built things");
  });
});
