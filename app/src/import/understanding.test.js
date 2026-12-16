import { describe, expect, it } from "vitest";
import { findDates, isDateOnly, withoutDate } from "./dates.js";
import { headingKind } from "./headings.js";
import { classify, pieces } from "./contact.js";
import { understand } from "./understand.js";
import { applyParts } from "./apply.js";
import { emptyResume } from "../resume/model.js";

const line = (text, o = {}) => ({ text, parts: o.parts ?? [text], page: 1, col: 0, x: 50, x2: 300, y: 0, size: 10, bullet: false, style: null, right: 500, logical: true, gap: 1, ...o });
const doc = (...lines) => ({ kind: "docx", lines: lines.map((l, i) => (typeof l === "string" ? line(l, { y: i * 14 }) : { ...l, y: i * 14 })), links: [] });
const part = (result, id) => result.parts.find((p) => p.id === id);

describe("dates", () => {
  const cases = [
    ["Apr 2022 - Present", "Apr 2022", "Present"],
    ["Sept. 2018 – Jan. 2020", "Sept. 2018", "Jan. 2020"],
    ["03/2019 bis 08/2021", "03/2019", "08/2021"],
    ["2015–2017", "2015", "2017"],
    ["Mai 2019 bis heute", "Mai 2019", "heute"],
    ["avril 2022 à aujourd'hui", "avril 2022", "aujourd'hui"],
    ["abril de 2020 a actualidad", "abril de 2020", "actualidad"],
    ["gennaio 2018 a oggi", "gennaio 2018", "oggi"],
    ["janeiro de 2017 até atualmente", "janeiro de 2017", "atualmente"],
    ["mei 2016 tot heden", "mei 2016", "heden"],
    ["March 2020 - Present (4 years 9 months)", "March 2020", "Present"],
    ["2022-04 – 2023-09", "2022-04", "2023-09"],
    ["15.03.2020 - 01.09.2021", "15.03.2020", "01.09.2021"],
    ["Summer 2019 - Winter 2020", "Summer 2019", "Winter 2020"],
  ];
  it.each(cases)("reads %s", (text, from, to) => {
    expect(findDates(text)).toMatchObject({ from, to, kind: "range" });
    expect(isDateOnly(text)).toBe(true);
  });

  it("reads a start with no end", () => {
    expect(findDates("seit 06.2021")).toMatchObject({ from: "06.2021", to: "", kind: "since" });
    expect(findDates("since 2019")).toMatchObject({ from: "2019", kind: "since" });
  });

  it("keeps what is around a date", () => {
    const text = "Product Manager (2019 - now)";
    expect(withoutDate(text, findDates(text))).toBe("Product Manager");
  });

  it("does not take a word that only looks like a month", () => {
    expect(findDates("Marketing 2019")).toMatchObject({ from: "2019", kind: "single" });
    expect(findDates("Marketing")).toBeNull();
    expect(findDates("Version 13.45.1234")).toBeNull();
  });
});

describe("headings", () => {
  it.each([
    ["WORK EXPERIENCE", "experience"], ["Berufserfahrung:", "experience"], ["Expérience professionnelle", "experience"], ["Experiencia laboral", "experience"],
    ["Experiência profissional", "experience"], ["Werkervaring", "experience"], ["Esperienza lavorativa", "experience"],
    ["Ausbildung", "education"], ["Formación académica", "education"], ["Opleiding", "education"], ["Istruzione e formazione", "education"],
    ["Kenntnisse", "skills"], ["Compétences", "skills"], ["Habilidades", "skills"], ["Vaardigheden", "skills"], ["Competenze", "skills"],
    ["Sprachen", "languages"], ["Idiomas", "languages"], ["Centres d’intérêt", "interests"], ["Hobbys", "interests"], ["Referenzen", "references"],
    ["Experience (continued)", "experience"], ["Skills & tools", "skills"],
  ])("knows %s", (text, id) => expect(headingKind(text)?.id).toBe(id));

  it("does not take a sentence for a heading", () => {
    expect(headingKind("I have experience in payments")).toBeNull();
    expect(headingKind("Senior Product Manager")).toBeNull();
  });
});

describe("contact details", () => {
  it("tells each kind apart and keeps the text as written", () => {
    expect(classify("maya.okafor@example.com")).toEqual({ field: "email", value: "maya.okafor@example.com" });
    expect(classify("Tel: +44 20 7946 0000")).toEqual({ field: "contact", value: "+44 20 7946 0000" });
    expect(classify("(555) 010-4477")?.field).toBe("contact");
    expect(classify("www.linkedin.com/in/maya-okafor (LinkedIn)")).toEqual({ field: "linkedin", value: "www.linkedin.com/in/maya-okafor" });
    expect(classify("github.com/maya-example")?.field).toBe("github");
    expect(classify("mayaokafor.example.com")?.field).toBe("portfolio");
    expect(classify("2019 - 2021")).toBeNull();
    expect(classify("Product Manager")).toBeNull();
  });

  it("cuts a line of run-together details", () => {
    expect(pieces({ parts: ["Title a@b.example +34 91 555 01 23 Valencia, España"] })).toEqual(["Title", "a@b.example", "+34 91 555 01 23", "Valencia, España"]);
  });
});

describe("understanding lines", () => {
  const maya = () =>
    doc(
      line("Maya Okafor", { style: "heading", size: 20 }),
      "Product Manager",
      "maya@example.com | +44 20 7946 0000 | London, UK",
      "Experience",
      line("Senior Product Manager, Ledgerline", { parts: ["Senior Product Manager, Ledgerline", "Apr 2022 - Present"] }),
      line("Own invoicing for 4,000 customers.", { bullet: true }),
      line("Product Manager", { parts: ["Product Manager", "Jun 2019 - Mar 2022"] }),
      "Tillpoint",
      line("Launched onboarding.", { bullet: true }),
      "Education",
      line("University of Leeds", { parts: ["University of Leeds", "2014 - 2017"] }),
      "BSc Economics",
      "Skills",
      "SQL, Roadmapping, Payments"
    );

  it("makes a part for each section, in the order of a resume", () => {
    const r = understand(maya());
    expect(r.parts.map((p) => p.id)).toEqual(["contact", "experience", "education", "skills"]);
    expect(part(r, "contact").info).toMatchObject({ name: "Maya Okafor", subtitle: "Product Manager", email: "maya@example.com", contact: "+44 20 7946 0000", address: "London, UK" });
    expect(part(r, "experience").entries.map((e) => e.fields.company)).toEqual(["Ledgerline", "Tillpoint"]);
    expect(part(r, "skills").tags).toEqual(["SQL", "Roadmapping", "Payments"]);
  });

  it("says how sure it is, and which fields it could not read", () => {
    const r = understand(doc("Experience", line("Senior Manager", { parts: ["Senior Manager", "2019 -"] }), line("Did a lot of things for a lot of people here.", { bullet: true })));
    const entry = part(r, "experience").entries[0];
    expect(entry.unread).toContain("company");
    expect(entry.unread).toContain("to");
    expect(entry.sure).not.toBe("high");
    expect(part(r, "experience").sure).toBe(entry.sure);
  });

  it("keeps a line it cannot place, with where it was", () => {
    const r = understand(doc("Maya Okafor", "maya@example.com | Open to relocation", "Experience", "Senior Product Manager", "Ledgerline", "Remote, Hybrid", "Apr 2022 - Present"));
    expect(r.unplaced.map((u) => u.text)).toContain("Open to relocation");
  });

  it("turns an unfamiliar heading into its own part", () => {
    const r = understand(
      doc("Maya Okafor", "Experience", line("Analyst, Northbank", { parts: ["Analyst, Northbank", "2017 - 2019"] }), line("Speaking", { style: "heading" }), line("Talk at ProductCon 2023", {}), line("Panel at FinTech Week 2022", {}))
    );
    const custom = r.parts.find((p) => p.custom);
    expect(custom.title).toBe("Speaking");
    expect(custom.sure).toBe("low");
    expect(custom.entries.length).toBeGreaterThan(0);
  });

  it("sets the page language from the headings", () => {
    const r = understand(doc("Jonas Brandtner", "Berufserfahrung", line("Entwickler, Frachtwerk", { parts: ["Entwickler, Frachtwerk", "03/2021 - heute"] }), "Ausbildung", "Technische Universität", "Kenntnisse", "Java, Kotlin"));
    expect(r.language).toBe("de");
    const resume = applyParts(emptyResume(), r.parts, { language: r.language });
    expect(resume.theme.language).toBe("de");
  });

  it("does not take a bare date as a phone number", () => {
    const r = understand(doc("Maya Okafor", "2019 - 2021", "Experience", "Analyst"));
    expect(part(r, "contact").info.contact).toBe("");
  });
});

describe("making the resume", () => {
  it("fills what was confirmed and nothing else, and is the same whatever the order", () => {
    const r = understand(
      doc("Maya Okafor", "maya@example.com", "Experience", line("Analyst, Northbank", { parts: ["Analyst, Northbank", "2017 - 2019"] }), line("Built reporting.", { bullet: true }), "Languages", "English (Native), German (B1)")
    );
    const base = emptyResume();
    const one = applyParts(base, r.parts);
    const two = applyParts(base, [...r.parts].reverse());
    expect(one).toEqual(two);
    expect(one.info.name).toBe("Maya Okafor");
    expect(one.experience[0]).toMatchObject({ postname: "Analyst", company: "Northbank", from: "2017", to: "2019", expdesc: "Built reporting." });
    expect(one.languages.map((l) => [l.name, l.level])).toEqual([["English", "Native"], ["German", "B1"]]);
    expect(one.sections.added).toContain("languages");
    expect(applyParts(base, r.parts.filter((p) => p.id === "contact")).experience[0].postname).toBe("");
    expect(base.info.name).toBe("");
  });

  it("keeps chosen leftover lines in an Other section", () => {
    const resume = applyParts(emptyResume(), [], { other: ["Open to relocation"] });
    expect(resume.custom.find((c) => c.title === "Other").entries[0].desc).toBe("Open to relocation");
  });
});

describe("files that are laid out in ways that used to confuse the reader", () => {
  const read = (...lines) => applyParts(emptyResume(), understand(doc(...lines)).parts);

  it("keeps 'at' inside a school name and reads a lone year after a comma as the date", () => {
    const r = read("Dmitri Vasquez", "dmitri@example.org", "Education", "BSc Computer Engineering, University of Texas at Dallas, 2014 - 2018", "High School Diploma, Northside High, 2011");
    expect(r.education[0]).toMatchObject({ school: "University of Texas at Dallas", course: "BSc Computer Engineering", from: "2014", to: "2018" });
    expect(r.education[1]).toMatchObject({ school: "Northside High", course: "High School Diploma", from: "2011" });
  });

  it("joins a name that wrapped onto two lines in a narrow column", () => {
    const big = { size: 22, logical: false, right: 150, x2: 150, col: 0 };
    const r = read(line("Marlene", big), line("Okonkwo-", big), line("Brandt", big), line("Senior Data Engineer", { size: 12, logical: false }), line("marlene@example.org", { logical: false }), "Experience");
    expect(r.info.name).toBe("Marlene Okonkwo-Brandt");
    expect(r.info.subtitle).toBe("Senior Data Engineer");
  });

  it("reads plain lines under a dated header as the description, not as the employer", () => {
    const r = read("Hana Moreau", "hana@example.org", "Experience", "Chef de projet, Nuage Studio 2020 - 2024", "Piloté la refonte du portail clients", "Mené une équipe de six personnes");
    expect(r.experience[0]).toMatchObject({ postname: "Chef de projet", company: "Nuage Studio", from: "2020", to: "2024" });
    expect(r.experience[0].expdesc).toContain("Piloté la refonte du portail clients");
    expect(r.experience).toHaveLength(1);
  });

  it("reads a list of jobs with no heading as experience, and says it was a guess", () => {
    const result = understand(doc("Oskar Brandvold", "oskar@example.org", "Welder with fifteen years in shipyards.", "Lead Welder 2012 - 2024", "Havnegata Skipsverft", "Certified in three weld procedures", "Foreman 2005 - 2012", "Nordic Yard AS"));
    const exp = part(result, "experience");
    expect(exp.entries[0].fields).toMatchObject({ postname: "Lead Welder", company: "Havnegata Skipsverft", from: "2012", to: "2024" });
    expect(exp.sure).not.toBe("high");
    expect(result.unplaced).toEqual([]);
  });

  it("says so when no heading is known (a language it does not read) and keeps every line", () => {
    const result = understand(doc("Tomasz Wieczorek", "tomasz@example.org", "DOŚWIADCZENIE ZAWODOWE", "Kierownik projektu 2018 - obecnie", "Baltic Wharf Sp. z o.o.", "WYKSZTAŁCENIE", "Magister zarządzania 2009 - 2014", "Uniwersytet Gdański", "UMIEJĘTNOŚCI", "Scrum, Jira"));
    expect(result.note).toBe("headings");
    expect(result.unplaced.map((u) => u.text)).toContain("DOŚWIADCZENIE ZAWODOWE");
    expect(part(result, "summary")).toBeUndefined();
  });

  it("takes contact icons off the line and splits a web address from the place before it", () => {
    expect(pieces({ parts: ["lena@example.org | +31 6 1234 5678 | Utrecht github.com/lena-demo"] })).toContain("github.com/lena-demo");
  });
});
