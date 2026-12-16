import { describe, expect, it } from "vitest";
import { check, checkText, linkProblem, phoneProblem, readDate, withoutDismissed } from "./check";
import { normalizeResume } from "./model";

const make = (patch = {}) => {
  const base = {
    mode: "professional",
    info: { name: "Maya Okafor", subtitle: "Product Manager", email: "maya@example.com", contact: "+44 20 7946 0000", linkedin: "linkedin.com/in/maya", userdesc: "Product manager with seven years in B2B payments." },
    experience: [
      { postname: "Senior Product Manager", company: "Ledgerline", from: "Apr 2022", to: "Present", expdesc: "Cut failed payments by 31% with smart retries.\nLaunched self-serve sign-up for 4,000 customers." },
      { postname: "Product Manager", company: "Tillpoint", from: "Jun 2019", to: "Mar 2022", expdesc: "Ran forty customer interviews a quarter." },
    ],
    education: [{ school: "University of Leeds", course: "BSc Economics", from: "2014", to: "2017", ach: "" }],
    skills: ["SQL"],
  };
  const r = normalizeResume({ ...base, ...patch, info: { ...base.info, ...(patch.info ?? {}) } });
  return r;
};
const rules = (list) => list.map((x) => x.rule);

describe("faults", () => {
  it("passes a sound resume with nothing to fix", () => {
    const r = check(make(), 1);
    expect(r.faults).toEqual([]);
    expect(r.fine).toContain("It fits one page");
    expect(r.fine).toContain("Your link is written correctly");
    expect(r.hints).toEqual([]);
  });

  it("finds a missing name and no way to contact", () => {
    const r = check(make({ info: { name: "", email: "", contact: "", linkedin: "" } }));
    expect(rules(r.faults)).toEqual(expect.arrayContaining(["name", "contact"]));
    expect(r.faults.find((f) => f.rule === "name").where).toEqual({ section: "info", field: "name" });
  });

  it("finds links that cannot work, and says why", () => {
    const r = check(make({ info: { linkedin: "linkedin.com", github: "my github", portfolio: "javascript:alert(1)" } }));
    const links = r.faults.filter((f) => f.rule === "link");
    expect(links).toHaveLength(3);
    expect(links[0].detail).toMatch(/last part/);
    expect(linkProblem("github.com/maya", { needsPath: true })).toBeNull();
    expect(linkProblem("https://example.com")).toBeNull();
    expect(linkProblem("maya")).toMatch(/site name/);
    expect(linkProblem("linkedin.com/in/", { needsPath: true })).toMatch(/last part/);
    expect(linkProblem("linkedin.com/in/maya-okafor", { needsPath: true })).toBeNull();
  });

  it("finds a broken link typed inside a point", () => {
    const r = check(make({ experience: [{ postname: "PM", company: "X", from: "2020", to: "2021", expdesc: "Shipped [the tool](nowhere) in a week." }] }));
    expect(r.faults.some((f) => f.rule === "link" && f.where.field === "expdesc")).toBe(true);
  });

  it("finds an email or phone that looks wrong", () => {
    const r = check(make({ info: { email: "maya@example", contact: "call me" } }));
    expect(rules(r.faults)).toEqual(expect.arrayContaining(["email", "phone"]));
    expect(phoneProblem("+44 (0)20 7946 0000 ext 12")).toBeNull();
    expect(phoneProblem("12345")).toMatch(/few/);
  });

  it("finds entries without dates or a title", () => {
    const r = check(make({ experience: [{ postname: "Analyst", company: "Northbank", from: "", to: "", expdesc: "Built reporting." }, { postname: "", company: "Tillpoint", from: "2019", to: "2020", expdesc: "" }] }));
    expect(rules(r.faults)).toEqual(expect.arrayContaining(["dates", "title"]));
    expect(r.faults.find((f) => f.rule === "dates").title).toBe("One job has no dates");
    expect(r.faults.find((f) => f.rule === "dates").where).toMatchObject({ section: "experience", index: 0 });
  });

  it("finds an end before a start, including in an earlier role", () => {
    const r = check(make({ experience: [{ postname: "PM", company: "X", from: "Mar 2022", to: "Jan 2021", expdesc: "" }, { postname: "PM", company: "Y", from: "2019", to: "2020", expdesc: "", roles: [{ postname: "Lead", from: "May 2018", to: "2017", expdesc: "" }] }] }));
    expect(r.faults.filter((f) => f.rule === "order")).toHaveLength(2);
    expect(check(make({ experience: [{ postname: "PM", company: "X", from: "Mar 2022", to: "Present", expdesc: "" }] })).faults.some((f) => f.rule === "order")).toBe(false);
  });

  it("finds a summary that stops in the middle", () => {
    expect(check(make({ info: { userdesc: "I build payments and" } })).faults.some((f) => f.rule === "summary")).toBe(true);
    expect(check(make({ info: { userdesc: "I build payments," } })).faults.some((f) => f.rule === "summary")).toBe(true);
    expect(check(make({ info: { userdesc: "I build payments." } })).faults.some((f) => f.rule === "summary")).toBe(false);
  });

  it("judges length by the page count: two pages for most, one for a first job", () => {
    expect(rules(check(make(), 3).faults)).toContain("pages");
    expect(rules(check(make(), 2).faults)).not.toContain("pages");
    expect(rules(check(make({ mode: "student" }), 2).faults)).toContain("pages");
    expect(rules(check(make(), null).faults)).not.toContain("pages");
  });

  it("flags a photo on an English page, not on a German one or when hidden", () => {
    const photo = "data:image/png;base64,AAAA";
    expect(rules(check(make({ info: { photourl: photo } })).faults)).toContain("photo");
    expect(rules(check(make({ info: { photourl: photo }, theme: { language: "de" } })).faults)).not.toContain("photo");
    expect(rules(check(make({ info: { photourl: photo }, theme: { photo: "hidden" } })).faults)).not.toContain("photo");
  });
});

describe("hints", () => {
  const points = (...lines) => make({ experience: [{ postname: "PM", company: "X", from: "2020", to: "2021", expdesc: lines.join("\n") }] });

  it("quote the person's words and ask a question", () => {
    const { hints } = check(points("Responsible for invoicing for 4,000 customers", "Built the roadmap.", "Built a reporting tool."));
    const duty = hints.find((h) => h.rule === "duty");
    expect(duty.title).toContain("Responsible for invoicing");
    expect(duty.detail).toMatch(/\?$/);
    const repeat = hints.find((h) => h.rule === "repeat");
    expect(repeat.title).toBe("Two points start with “Built”");
    for (const h of hints) expect(h.detail).toMatch(/\?$/);
  });

  it("find a leading I, filler, and a very long point", () => {
    const long = `Led ${"the work of many teams across several regions ".repeat(8)}to a result.`;
    const { hints } = check(points("I managed the team and was a team player.", long));
    expect(rules(hints)).toEqual(expect.arrayContaining(["first-person", "filler", "long"]));
  });

  it("find mixed date styles, not a mix of present and years", () => {
    const mixed = make({ experience: [{ postname: "PM", company: "X", from: "Apr 2022", to: "Present", expdesc: "" }, { postname: "PM", company: "Y", from: "03/2019", to: "04/2022", expdesc: "" }] });
    expect(rules(check(mixed).hints)).toContain("dates-style");
    expect(rules(check(make()).hints)).not.toContain("dates-style");
  });

  it("apply to English only", () => {
    const german = make({ theme: { language: "de" }, info: { userdesc: "Ich leite Teams und bin ein Teamplayer." }, experience: [{ postname: "Leiter", company: "X", from: "2020", to: "2021", expdesc: "Verantwortlich für die Rechnungen.\nVerantwortlich für den Einkauf.\nVerantwortlich für alles." }] });
    expect(check(german).hints).toEqual([]);
    const chinese = make({ info: { userdesc: "我负责产品团队。" }, experience: [{ postname: "经理", company: "X", from: "2020", to: "2021", expdesc: "负责支付产品\n负责增长" }] });
    expect(check(chinese).hints).toEqual([]);
  });

  it("stay dismissed until the words change", () => {
    const r = check(points("Responsible for invoicing"));
    const id = r.hints[0].id;
    expect(withoutDismissed(r, [id]).hints.some((h) => h.id === id)).toBe(false);
    const edited = check(points("Responsible for invoicing and billing"));
    expect(edited.hints.some((h) => h.id === id)).toBe(false);
    expect(withoutDismissed(edited, [id]).hints.length).toBe(edited.hints.length);
  });
});

describe("never a score", () => {
  it("has no number that rates the resume, and no claim about employers or software", () => {
    const r = check(make(), 1);
    const everything = JSON.stringify(r) + checkText(r);
    expect(everything).not.toMatch(/score|%|percent|beat|ATS|recruiter|hiring software/i);
    expect(Object.keys(r).sort()).toEqual(["faults", "fine", "hints"]);
  });
  it("has no dashes in what it says", () => {
    const r = check(make({ info: { name: "", linkedin: "x", userdesc: "and" } }), 4);
    expect(JSON.stringify(r)).not.toMatch(/[—–]/);
  });
});

describe("dates", () => {
  it("are read in the usual styles", () => {
    expect(readDate("Apr 2022")).toMatchObject({ year: 2022, month: 4, style: "month-short" });
    expect(readDate("September 2020")).toMatchObject({ month: 9, style: "month-long" });
    expect(readDate("04/2022")).toMatchObject({ year: 2022, month: 4, style: "numeric" });
    expect(readDate("2022")).toMatchObject({ year: 2022, style: "year" });
    expect(readDate("Present")).toMatchObject({ present: true });
    expect(readDate("summer")).toBeNull();
  });
});

describe("other scripts and small gaps", () => {
  it("accepts correct phone numbers in other digits, with labels, or two of them", () => {
    for (const v of ["+٩٦٦ ٥٥ ١٢٣ ٤٥٦٧", "०१२३ ४५६ ७८९०", "+1 (555) 123-4567 (mobile)", "tel: +44 20 7946 0000", "+44 20 7946 0000 / +44 7700 900123", "+44 20 7946 0000; +91 98765 43210"]) expect(phoneProblem(v)).toBeNull();
    for (const v of ["123456", "0000000000", "call me", "12345"]) expect(phoneProblem(v)).not.toBeNull();
    expect(check(make({ info: { contact: "+٩٦٦ ٥٥ ١٢٣ ٤٥٦٧" } }), 1).faults).toEqual([]);
  });

  it("does not say a link works when only its shape was tested, and sends the wrong site back", () => {
    expect(linkProblem("facebook.com/maya", { needsPath: true, site: { name: "LinkedIn", domain: "linkedin.com" } })).toMatch(/LinkedIn/);
    expect(linkProblem("uk.linkedin.com/in/maya", { needsPath: true, site: { name: "LinkedIn", domain: "linkedin.com" } })).toBeNull();
    expect(rules(check(make({ info: { github: "gitlab.com/maya" } }), 1).faults)).toContain("link");
    expect(check(make(), 1).fine.join(" ")).not.toMatch(/opens/);
  });

  it("reads dates in Arabic-Indic digits and Japanese eras", () => {
    expect(readDate("٢٠٢٢")).toMatchObject({ year: 2022 });
    expect(readDate("令和4年")).toMatchObject({ year: 2022 });
    expect(readDate("平成30年")).toMatchObject({ year: 2018 });
    const bad = (from, to) => make({ experience: [{ postname: "A", company: "B", from, to, expdesc: "x" }] });
    expect(rules(check(bad("٢٠٢٢", "٢٠١٩"), 1).faults)).toContain("order");
    expect(rules(check(bad("令和4年", "平成30年"), 1).faults)).toContain("order");
  });

  it("finds more wrong emails, a name of one dot, and a summary that ends 'I am'", () => {
    for (const e of ["a@b.12", ".a@b.com", "a@-b.com", "a..b@c.com"]) expect(rules(check(make({ info: { email: e } }), 1).faults)).toContain("email");
    expect(check(make({ info: { email: "maya.o@mail.example.co.uk" } }), 1).faults).toEqual([]);
    expect(rules(check(make({ info: { name: "." } }), 1).faults)).toContain("name");
    expect(rules(check(make({ info: { userdesc: "Product manager and I am" } }), 1).faults)).toContain("summary");
  });

  it("stays fast on a field full of brackets", () => {
    const hostile = `${"[".repeat(20000)}a](${"b".repeat(20000)}`;
    const t = Date.now();
    check(make({ experience: [{ postname: "A", company: "B", from: "2020", to: "2021", expdesc: hostile }] }), 1);
    expect(Date.now() - t).toBeLessThan(400);
  });
});
