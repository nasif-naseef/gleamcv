import { describe, expect, it } from "vitest";
import { emptyResume, newCustomSection, normalizeResume } from "./model";
import { changedPlaces, diffResumes } from "./review";
import { revertAll, revertChange } from "./revert";

function base() {
  const r = emptyResume();
  r.info.name = "Ada Byron";
  r.info.email = "ada@example.com";
  r.experience = [
    { postname: "Engineer", company: "Ledgerline", from: "2021", to: "", expdesc: "Built the ledger\nCut costs 20%\nLed 3 people" },
    { postname: "Intern", company: "Acme", from: "2019", to: "2020", expdesc: "Wrote tests" },
  ];
  r.skills = ["Go", "SQL"];
  return normalizeResume(r);
}
const edit = (fn) => {
  const r = structuredClone(base());
  fn(r);
  return normalizeResume(r);
};
const texts = (before, after) => diffResumes(before, after).map((c) => c.text);

describe("diffResumes", () => {
  it("finds nothing when nothing changed", () => {
    expect(diffResumes(base(), base())).toEqual([]);
  });

  it("names a changed bullet by section, entry and line", () => {
    const after = edit((r) => (r.experience[0].expdesc = "Built the ledger\nCut costs 35%\nLed 3 people"));
    expect(texts(base(), after)).toEqual(["Experience › Ledgerline › bullet 2 changed"]);
  });

  it("reports added and removed bullets", () => {
    const added = edit((r) => (r.experience[1].expdesc += "\nShipped CI"));
    expect(texts(base(), added)).toEqual(["Experience › Acme › bullet 2 added"]);
    const removed = edit((r) => (r.experience[0].expdesc = "Built the ledger"));
    expect(texts(base(), removed)).toEqual(["Experience › Ledgerline › bullet 2 removed", "Experience › Ledgerline › bullet 3 removed"]);
  });

  it("reports profile fields and entry fields", () => {
    const after = edit((r) => {
      r.info.subtitle = "Backend engineer";
      r.experience[0].postname = "Senior engineer";
    });
    expect(texts(base(), after)).toEqual(["About you › headline added", "Experience › Ledgerline › job title changed"]);
  });

  it("reports whole entries added or removed", () => {
    const added = edit((r) => r.experience.push({ postname: "CTO", company: "Nova", from: "", to: "", expdesc: "" }));
    expect(texts(base(), added)).toEqual(["Experience › Nova added"]);
    const removed = edit((r) => r.experience.pop());
    expect(texts(base(), removed)).toEqual(["Experience › Acme removed"]);
  });

  it("reports tags, section order, hidden sections and theme", () => {
    const after = edit((r) => {
      r.skills = ["Go", "Rust"];
      r.sections.order = ["skills", "experience", "education", "projects", "certificates", "achievements"];
      r.sections.hidden = ["projects"];
      r.theme.size = "small";
    });
    expect(texts(base(), after)).toEqual([
      "Skills › Rust added",
      "Skills › SQL removed",
      "Section order changed",
      "Projects › hidden changed",
      "Look › size changed",
    ]);
  });

  it("reports custom sections by id and earlier roles", () => {
    const withCustom = edit((r) => {
      const c = newCustomSection("custom-talks");
      c.title = "Talks";
      r.custom = [c];
    });
    const after = normalizeResume({ ...structuredClone(withCustom), custom: [{ ...withCustom.custom[0], title: "Speaking" }] });
    expect(texts(withCustom, after)).toEqual(["Speaking › section title changed"]);
    expect(texts(base(), withCustom)).toEqual(["Talks added"]);
    const roles = edit((r) => (r.experience[0].roles = [{ postname: "Junior", from: "2020", to: "2021", expdesc: "" }]));
    expect(texts(base(), roles)).toEqual(["Experience › Ledgerline › earlier role 1 added"]);
  });

  it("gives every change a unique key", () => {
    const after = edit((r) => {
      r.experience[0].expdesc = "a\nb\nc";
      r.info.name = "Ada";
      r.skills = [];
    });
    const keys = diffResumes(base(), after).map((c) => c.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe("revertChange", () => {
  it("puts back one bullet and leaves the others", () => {
    const after = edit((r) => (r.experience[0].expdesc = "Built the ledger v2\nCut costs 35%\nLed 3 people"));
    const [first, second] = diffResumes(base(), after);
    const undone = revertChange(after, second);
    expect(undone.experience[0].expdesc).toBe("Built the ledger v2\nCut costs 20%\nLed 3 people");
    expect(diffResumes(base(), undone)).toEqual([first]);
  });

  it("takes back added and removed bullets", () => {
    const added = edit((r) => (r.experience[1].expdesc += "\nShipped CI"));
    expect(revertChange(added, diffResumes(base(), added)[0])).toEqual(base());
    const removed = edit((r) => (r.experience[0].expdesc = "Built the ledger\nLed 3 people"));
    expect(revertAll(removed, diffResumes(base(), removed))).toEqual(base());
  });

  it("takes back fields, entries, tags, sections, custom sections and theme", () => {
    const after = edit((r) => {
      r.info.subtitle = "Backend";
      r.info.email = "";
      r.experience.push({ postname: "CTO", company: "Nova", from: "", to: "", expdesc: "" });
      r.education = [];
      r.skills = ["Go", "Rust"];
      r.sections.order = ["skills", "experience"];
      r.sections.hidden = ["projects"];
      r.theme.size = "small";
      const c = newCustomSection("custom-talks");
      c.title = "Talks";
      r.custom = [c];
      r.experience[0].roles = [{ postname: "Junior", from: "", to: "", expdesc: "" }];
    });
    const changes = diffResumes(base(), after);
    for (const c of changes) {
      const one = normalizeResume(revertChange(after, c));
      expect(diffResumes(base(), one).map((x) => x.key)).not.toContain(c.key);
      expect(diffResumes(base(), one)).toHaveLength(changes.length - 1);
    }
    expect(normalizeResume(revertAll(after, changes))).toEqual(base());
  });

  it("does not change the resume it is given", () => {
    const after = edit((r) => (r.info.name = "Ada L."));
    const copy = structuredClone(after);
    revertChange(after, diffResumes(base(), after)[0]);
    expect(after).toEqual(copy);
  });
});

describe("changedPlaces", () => {
  it("lists every level of each changed path for highlighting", () => {
    const after = edit((r) => (r.experience[0].company = "Ledgerline Ltd"));
    const places = changedPlaces(diffResumes(base(), after));
    expect(places.has("experience.0")).toBe(true);
    expect(places.has("experience.0.company")).toBe(true);
    expect(places.has("experience.1")).toBe(false);
  });
});
