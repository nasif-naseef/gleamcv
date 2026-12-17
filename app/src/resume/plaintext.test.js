import { describe, expect, it } from "vitest";
import { normalizeResume } from "./model";
import { inlineText, resumeDocument, toPlainText } from "./plaintext";

const base = () => ({
  mode: "professional",
  info: {
    name: "Ada Lovelace", subtitle: "Engineer", userdesc: "I build **engines**. See [my site](https://ada.dev).",
    email: "ada@example.com", contact: "+44 1", address: "London", github: "https://github.com/ada", linkedin: "", portfolio: "",
  },
  experience: [
    {
      postname: "Lead", company: "Analytical Co", from: "2020", to: "Present", expdesc: "- Shipped *it*\n• Grew team",
      roles: [{ postname: "Junior", from: "2018", to: "2020", expdesc: "Learned" }],
    },
  ],
  education: [{ school: "Uni", course: "Maths", from: "2014", to: "2018", ach: "First" }],
  projects: [{ name: "Engine", link: "engine.dev", tech: "Brass", desc: "Computes things" }],
  certificates: [{ name: "Cert", link: "", certified: "Board", desc: "" }],
  skills: ["Maths", "Code"],
  achievements: ["Won a [prize](https://p.org)"],
  interests: ["Poetry"],
  languages: [{ name: "French", level: "Fluent" }],
  volunteering: [{ role: "Mentor", org: "Club", from: "2019", to: "", desc: "Taught" }],
  references: [{ name: "Charles", relation: "Colleague", email: "c@example.com", phone: "123" }],
  custom: [{ id: "custom-pubs", title: "Publications", entries: [{ title: "Notes", subtitle: "Journal", from: "1843", to: "", desc: "Note G" }] }],
});

describe("inlineText", () => {
  it("strips emphasis and shows link addresses", () => {
    expect(inlineText("**a** *b* [c](https://c.io)")).toBe("a b c (https://c.io)");
    expect(inlineText("[https://c.io](https://c.io)")).toBe("https://c.io");
  });
});

describe("toPlainText", () => {
  const text = toPlainText(normalizeResume(base()));

  it("starts with the header, summary and contacts", () => {
    expect(text.split("\n").slice(0, 4)).toEqual(["Ada Lovelace", "Engineer", "", "I build engines. See my site (https://ada.dev)."]);
    expect(text).toContain("ada@example.com | +44 1 | London | https://github.com/ada");
  });

  it("writes experience with dates, company, bullets and earlier roles", () => {
    expect(text).toContain("EXPERIENCE\n\nLead, Analytical Co | 2020 – Present\n• Shipped it\n• Grew team\n\nJunior, Analytical Co | 2018 – 2020\n• Learned");
  });

  it("writes every section type", () => {
    expect(text).toContain("EDUCATION\n\nUni, Maths | 2014 – 2018\n• First");
    expect(text).toContain("PROJECTS\n\nEngine (https://engine.dev)\nBuilt with Brass\nComputes things");
    expect(text).toContain("CERTIFICATES\n\nCert\nIssued by Board");
    expect(text).toContain("SKILLS\n\nMaths, Code");
    expect(text).toContain("ACHIEVEMENTS\n\n• Won a prize (https://p.org)");
    expect(text).toContain("INTERESTS\n\nPoetry");
    expect(text).toContain("LANGUAGES\n\nFrench: Fluent");
    expect(text).toContain("VOLUNTEERING\n\nMentor, Club | 2019\n• Taught");
    expect(text).toContain("REFERENCES\n\nCharles\nColleague\nc@example.com | 123");
    expect(text).toContain("PUBLICATIONS\n\nNotes, Journal | 1843\n• Note G");
  });

  it("follows the mode order and a custom order, and leaves out hidden sections", () => {
    const heads = (r) => toPlainText(normalizeResume(r)).split("\n").filter((l) => /^[A-Z ]{4,}$/.test(l));
    expect(heads({ ...base(), mode: "student" }).slice(0, 3)).toEqual(["EDUCATION", "PROJECTS", "SKILLS"]);
    expect(heads({ ...base(), mode: "developer" }).slice(0, 2)).toEqual(["PROJECTS", "SKILLS"]);
    const custom = heads({ ...base(), sections: { order: ["skills", "experience"], hidden: ["education", "custom-pubs"] } });
    expect(custom.slice(0, 2)).toEqual(["SKILLS", "EXPERIENCE"]);
    expect(custom).not.toContain("EDUCATION");
    expect(custom).not.toContain("PUBLICATIONS");
  });

  it("uses the page language for headings and fixed words", () => {
    const de = toPlainText(normalizeResume({ ...base(), theme: { language: "de" } }));
    expect(de).toContain("BERUFSERFAHRUNG");
    expect(de).toContain("2020 – heute");
    expect(de).toContain("Umgesetzt mit Brass");
    expect(de).toContain("French: Fließend");
  });

  it("skips empty sections and handles an empty resume", () => {
    expect(toPlainText(normalizeResume({}))).toBe("");
    expect(resumeDocument(normalizeResume({ info: { name: "A" } })).sections).toEqual([]);
  });
});

describe("entries typed without a title", () => {
  const sparse = () =>
    normalizeResume({
      ...base(),
      experience: [
        { postname: "", company: "Acme", from: "2020", to: "2022", expdesc: "-30% load time" },
        { postname: "", company: "", from: "", to: "", expdesc: "", roles: [{ postname: "Junior", from: "2018", to: "2020" }] },
        { postname: "", company: "", from: "", to: "", expdesc: "" },
      ],
      education: [{ school: "", course: "Maths", from: "", to: "", ach: "" }],
      custom: [{ id: "custom-x", title: "Talks", entries: [{ title: "", subtitle: "Conf", from: "2023", to: "", desc: "" }] }],
    });

  it("heads an entry by its company, skips a blank card and keeps a minus sign", () => {
    const doc = resumeDocument(sparse());
    const jobs = doc.sections.find((s) => s.id === "experience").entries;
    expect(jobs.map((e) => [e.title, e.org])).toEqual([["Acme", ""], ["Junior", ""]]);
    expect(jobs[0].bullets).toEqual(["-30% load time"]);
    expect(doc.sections.find((s) => s.id === "education").entries[0].title).toBe("Maths");
    expect(doc.sections.find((s) => s.id === "custom-x").entries[0].title).toBe("Conf");
  });

  it("puts them in the plain text", () => {
    const text = toPlainText(sparse());
    expect(text).toContain("Acme | 2020 – 2022");
    expect(text).toContain("• -30% load time");
    expect(text).toContain("Conf | 2023");
  });
});
