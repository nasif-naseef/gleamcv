import { describe, test, it, expect, beforeEach } from "vitest";
import {
  STORAGE_KEY,
  emptyResume,
  normalizeResume,
  blankEntry,
  isResumeEmpty,
  loadResume,
  saveResume,
  clearResume,
  migrateLegacyStorage,
  normalizeUrl,
  SECTION_IDS,
  visibleSections,
  startsNewPage,
  sectionOrder,
  isLetterEmpty,
} from "./model";
import { getMode } from "./modes";
import { browserPaper } from "./paper";
import { newResume } from "./styles";

beforeEach(() => localStorage.clear());

describe("emptyResume", () => {
  test("starts each entry section with one empty entry", () => {
    const r = emptyResume();
    expect(r.experience).toHaveLength(1);
    expect(r.education).toHaveLength(1);
    expect(r.projects).toHaveLength(1);
    expect(r.certificates).toHaveLength(1);
    expect(r.skills).toEqual([]);
    expect(r.achievements).toEqual([]);
  });

  test("returns fresh objects each call", () => {
    const a = emptyResume();
    const b = emptyResume();
    a.experience[0].company = "x";
    expect(b.experience[0].company).toBe("");
  });

  test("defaults to professional mode, and keeps a valid stored mode", () => {
    expect(emptyResume().mode).toBe("professional");
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ mode: "student" }));
    expect(loadResume().mode).toBe("student");
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ mode: "astronaut" }));
    expect(loadResume().mode).toBe("professional");
  });

  test("has the default theme", () => {
    expect(emptyResume().theme).toMatchObject({
      primary: "#34678c",
      secondary: "rgb(242, 100, 100)",
      fontFamily: "Instrument Sans Variable",
      activeIndex: 0,
    });
    expect(emptyResume().theme.palette.length).toBeGreaterThan(0);
  });
});

describe("isResumeEmpty", () => {
  test("is true for a new resume", () => {
    expect(isResumeEmpty(emptyResume())).toBe(true);
  });

  test.each([
    ["info", (r) => (r.info.name = "Jane")],
    ["skills", (r) => r.skills.push("JS")],
    ["achievements", (r) => r.achievements.push("Won")],
    ["experience", (r) => (r.experience[0].company = "Acme")],
    ["education", (r) => (r.education[0].school = "MIT")],
    ["projects", (r) => (r.projects[0].desc = "x")],
    // The old code checked projects twice and never certificates.
    ["certificates", (r) => (r.certificates[0].certified = "AWS")],
  ])("is false when %s has content", (_, fill) => {
    const r = emptyResume();
    fill(r);
    expect(isResumeEmpty(r)).toBe(false);
  });

  test("ignores theme changes", () => {
    const r = emptyResume();
    r.theme.primary = "red";
    expect(isResumeEmpty(r)).toBe(true);
  });
});

describe("normalizeUrl", () => {
  test.each([
    ["github.com/jane", "https://github.com/jane"],
    ["  https://x.dev ", "https://x.dev"],
    ["mailto:a@b.c", "mailto:a@b.c"],
    ["", ""],
  ])("%s -> %s", (input, out) => expect(normalizeUrl(input)).toBe(out));
});

describe("save / load", () => {
  test("saveResume reports failure instead of throwing", () => {
    const full = { setItem: () => { throw new Error("QuotaExceededError"); } };
    expect(saveResume(emptyResume(), full)).toBe(false);
    expect(saveResume(emptyResume())).toBe(true);
  });

  test("round-trips through localStorage", () => {
    const r = emptyResume();
    r.info.name = "Jane";
    r.projects[0].name = "App";
    r.theme.fontFamily = "Georgia";
    saveResume(r);
    expect(loadResume()).toEqual(r);
  });

  test("returns a new resume, on its audience's template, when nothing is stored", () => {
    expect(loadResume()).toEqual(newResume(browserPaper()));
  });

  test("a saved resume that says auto keeps auto, and an empty one still normalises to auto", () => {
    expect(loadResume().theme.template).toBe("quiet");
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ info: { name: "Jane" }, theme: { template: "auto" } }));
    expect(loadResume().theme.template).toBe("auto");
    expect(normalizeResume({}).theme.template).toBe("auto");
  });

  test("returns an empty resume when stored JSON is corrupt", () => {
    localStorage.setItem(STORAGE_KEY, "{not json");
    expect(loadResume()).toEqual(newResume(browserPaper()));
  });

  test("fills in fields missing from stored data", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ info: { name: "Jane" }, projects: [{ name: "A" }] })
    );
    const r = loadResume();
    expect(r.info.name).toBe("Jane");
    expect(r.info.email).toBe("");
    expect(r.projects).toEqual([{ ...blankEntry("projects"), name: "A" }]);
    expect(r.experience).toHaveLength(1);
    expect(r.theme.primary).toBe("#34678c");
  });

  test("clearResume removes new and legacy keys", () => {
    saveResume(emptyResume());
    localStorage.setItem("name", "Old");
    localStorage.setItem("exp", "[]");
    clearResume();
    expect(localStorage.length).toBe(0);
  });
});

describe("migrateLegacyStorage", () => {
  const exp = (postname) => ({ postname, company: "", from: "", to: "", expdesc: "" });

  test("returns null when there is no legacy data", () => {
    expect(migrateLegacyStorage(localStorage)).toBeNull();
  });

  test("converts the old per-field keys", () => {
    localStorage.setItem("name", "Jane");
    localStorage.setItem("email", "j@x.com");
    localStorage.setItem("skills", JSON.stringify(["JS"]));
    localStorage.setItem("list", JSON.stringify(["Won"]));
    localStorage.setItem(
      "edu",
      JSON.stringify({
        edu_1: { school: "MIT", course: "CS", from: "1", to: "2", ach: "" },
        edu_2: { school: "Yale", course: "", from: "", to: "", ach: "" },
      })
    );
    localStorage.setItem("exp", JSON.stringify([exp("Dev"), exp(""), exp(""), exp(""), exp(""), exp("")]));
    localStorage.setItem(
      "certificate",
      JSON.stringify([{ name: "AWS", link: "", certified: "Amazon", desc: "" }])
    );
    localStorage.setItem("themes", JSON.stringify([["#000", "#fff"]]));
    localStorage.setItem("theme_primary", "#000");
    localStorage.setItem("theme_secondary", "#fff");
    localStorage.setItem("activeColor", "3");

    const r = migrateLegacyStorage(localStorage);
    expect(r.info.name).toBe("Jane");
    expect(r.info.email).toBe("j@x.com");
    expect(r.skills).toEqual(["JS"]);
    expect(r.achievements).toEqual(["Won"]);
    expect(r.education.map((e) => e.school)).toEqual(["MIT", "Yale"]);
    // The old fixed slots were mostly blank; only filled entries are kept.
    expect(r.experience).toEqual([{ ...exp("Dev") }]);
    expect(r.certificates).toHaveLength(1);
    expect(r.certificates[0].certified).toBe("Amazon");
    // A section with nothing filled still gets one empty entry to edit.
    expect(r.projects).toEqual([blankEntry("projects")]);
    expect(r.theme).toMatchObject({
      primary: "#000",
      secondary: "#fff",
      activeIndex: 3,
      palette: [["#000", "#fff"]],
    });
  });

  test("survives corrupt legacy JSON", () => {
    localStorage.setItem("name", "Jane");
    localStorage.setItem("skills", "oops");
    const r = migrateLegacyStorage(localStorage);
    expect(r.info.name).toBe("Jane");
    expect(r.skills).toEqual([]);
  });

  test("loadResume falls back to legacy data", () => {
    localStorage.setItem("name", "Jane");
    expect(loadResume().info.name).toBe("Jane");
  });

  test("new-format data wins over legacy keys", () => {
    localStorage.setItem("name", "Old");
    const r = emptyResume();
    r.info.name = "New";
    saveResume(r);
    expect(loadResume().info.name).toBe("New");
  });
});

describe("section arrangement", () => {
  it("defaults to the mode's order with nothing hidden", () => {
    expect(emptyResume().sections).toEqual({ order: null, hidden: [], added: [], newPage: [] });
  });

  it("loads an old resume with no new-page list as all off, and cleans a stored one", () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ sections: { order: null, hidden: [] } }));
    expect(loadResume(localStorage).sections.newPage).toEqual([]);
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ sections: { newPage: ["education", "nope", "education", 3] } })
    );
    expect(loadResume(localStorage).sections.newPage).toEqual(["education"]);
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ sections: { newPage: "education" } }));
    expect(loadResume(localStorage).sections.newPage).toEqual([]);
  });

  it("startsNewPage is off for side-column sections in two-column templates", () => {
    const resume = { ...emptyResume(), sections: { ...emptyResume().sections, newPage: ["experience", "skills"] } };
    const as = (mode, template = "auto") => ({ ...resume, mode, theme: { ...resume.theme, template } });
    expect(startsNewPage(as("professional"), "skills")).toBe(true);
    expect(startsNewPage(as("developer"), "experience")).toBe(true);
    expect(startsNewPage(as("developer"), "skills")).toBe(false);
    expect(startsNewPage(as("developer"), "projects")).toBe(false);
    // The template decides, not the mode.
    expect(startsNewPage(as("developer", "rail"), "skills")).toBe(true);
    expect(startsNewPage(as("student", "columns"), "skills")).toBe(false);
  });

  it("cleans a stored arrangement: unknown ids dropped, missing ones appended", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ sections: { order: ["skills", "nope", "skills", "projects"], hidden: ["x", "education"] } })
    );
    const { sections } = loadResume(localStorage);
    expect(sections.order.slice(0, 2)).toEqual(["skills", "projects"]);
    expect(sections.order).toHaveLength(SECTION_IDS.length);
    expect(sections.hidden).toEqual(["education"]);
  });

  it("visibleSections follows the custom order and leaves hidden ones out", () => {
    const resume = { ...emptyResume(), sections: { order: null, hidden: ["skills"] } };
    expect(visibleSections(resume, getMode("professional"))).toEqual(
      getMode("professional").order.filter((id) => id !== "skills")
    );
  });
});

describe("optional and custom sections", () => {
  it("adds an optional section that has content, even if it wasn't marked added", () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ languages: [{ name: "Welsh", level: "Native" }] }));
    expect(loadResume(localStorage).sections.added).toEqual(["languages"]);
  });

  it("keeps valid custom sections, drops broken ones, and lets their ids be ordered", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        custom: [
          { id: "custom-a", title: "Talks", entries: [{ title: "Hello", extra: 1 }] },
          { id: "custom-a", title: "Dup" },
          { id: "bad", title: "No prefix" },
          "nope",
        ],
        sections: { order: ["custom-a", "skills"], hidden: ["custom-zzz"] },
      })
    );
    const r = loadResume(localStorage);
    expect(r.custom).toEqual([
      { id: "custom-a", title: "Talks", entries: [{ title: "Hello", subtitle: "", from: "", to: "", desc: "" }] },
    ]);
    expect(r.sections.order.slice(0, 2)).toEqual(["custom-a", "skills"]);
    expect(r.sections.hidden).toEqual([]);
    expect(sectionOrder(r, getMode("professional"))[0]).toBe("custom-a");
  });

  it("only core sections are in a new resume's order", () => {
    expect(sectionOrder(emptyResume(), getMode("student"))).toEqual(getMode("student").order);
  });
});

describe("page options", () => {
  it("default, and reject values that aren't allowed", () => {
    expect(emptyResume().theme).toMatchObject({ size: "medium", spacing: "normal", margins: "normal", align: "left", photo: "auto" });
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ theme: { size: "huge", align: "center" } }));
    expect(loadResume(localStorage).theme).toMatchObject({ size: "medium", align: "center" });
  });
});

describe("cover letter", () => {
  it("starts empty and keeps only known string fields", () => {
    expect(isLetterEmpty(emptyResume())).toBe(true);
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ letter: { body: "Hi", extra: "x", company: 5 } }));
    const { letter } = loadResume(localStorage);
    expect(letter.body).toBe("Hi");
    expect(letter.company).toBe("");
    expect(letter.extra).toBeUndefined();
  });
});

describe("several roles at one company", () => {
  const saved = {
    experience: [
      {
        postname: "Senior Engineer", company: "Acme", from: "2023", to: "Present", expdesc: "Led",
        roles: [{ postname: "Engineer", from: "2021", to: "2023", expdesc: "Built", extra: 1 }, "junk", null],
      },
      { postname: "Intern", company: "Beta", from: "2020", to: "2020", expdesc: "" },
    ],
  };

  it("keeps earlier roles, cleaned, and drops what isn't a role", () => {
    saveResume(saved);
    const [acme, beta] = loadResume().experience;
    expect(acme.roles).toEqual([{ postname: "Engineer", from: "2021", to: "2023", expdesc: "Built" }]);
    // A single-role entry keeps exactly its old shape: no roles key at all.
    expect(beta).toEqual({ postname: "Intern", company: "Beta", from: "2020", to: "2020", expdesc: "" });
    expect("roles" in blankEntry("experience")).toBe(false);
  });

  it("drops an empty or invalid roles value instead of storing it", () => {
    saveResume({ experience: [{ postname: "A", roles: [] }, { postname: "B", roles: "x" }] });
    expect(loadResume().experience.every((e) => !("roles" in e))).toBe(true);
  });

  it("is only for experience", () => {
    saveResume({ education: [{ school: "U", roles: [{ postname: "x" }] }] });
    expect("roles" in loadResume().education[0]).toBe(false);
  });

  it("counts a role's text as content", () => {
    const r = emptyResume();
    r.experience = [{ ...blankEntry("experience"), roles: [{ postname: "Engineer", from: "", to: "", expdesc: "" }] }];
    expect(isResumeEmpty(r)).toBe(false);
  });
});

describe("right-to-left page languages", () => {
  it("keeps ar, he and fa as page languages and drops unknown ones", () => {
    for (const language of ["ar", "he", "fa"]) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ theme: { language } }));
      expect(loadResume(localStorage).theme.language).toBe(language);
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ theme: { language: "rtl" } }));
    expect(loadResume(localStorage).theme.language).toBe("en");
  });
});

// A file from someone else (a share link, a backup, an agent's file) must not make
// the page fetch from another site: a photo is only ever an embedded picture, and
// a colour only one the app's own parser reads (it reaches CSS, where url() loads).
describe("pictures and colours from other people's files", () => {
  const photo = (photourl) => normalizeResume({ info: { photourl } }).info.photourl;
  const theme = (t) => normalizeResume({ theme: t }).theme;
  const pic = (type) => `data:image/${type};base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==`;
  const bad = [
    "url(http://tracker.example/c.png)",
    "url('//tracker.example/c.png')",
    "#fff url(https://tracker.example/c.png)",
    "red; background: url(http://tracker.example/c.png)",
    "expression(alert(1))",
  ];

  test.each([
    ["http", "http://tracker.example/p.png"],
    ["https", "https://tracker.example/p.png"],
    ["protocol-relative", "//tracker.example/p.png"],
    ["a javascript: address", "javascript:alert(1)"],
    ["an SVG picture", pic("svg+xml")],
    ["an SVG picture that isn't base64", "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'/>"],
    ["a web page", "data:text/html;base64,PGgxPmhpPC9oMT4="],
    ["a picture that isn't base64", "data:image/png,abc"],
    ["a blob", "blob:https://tracker.example/1"],
    ["a relative path", "photo.png"],
  ])("clears a photo that is %s", (_, value) => {
    expect(photo(value)).toBe("");
  });

  test.each(["png", "jpeg", "jpg", "webp", "gif"])("keeps an embedded %s picture as it is", (type) => {
    expect(photo(pic(type))).toBe(pic(type));
  });

  test.each(bad)("falls back, as if unset, for the colour %s", (value) => {
    const unset = normalizeResume({ theme: { template: "timetable" } });
    const given = normalizeResume({ theme: { template: "timetable", primary: value, secondary: value } });
    expect(given).toEqual(unset);
    expect(theme({ size: "large", primary: value, secondary: value })).toMatchObject({ primary: "#34678c", secondary: "rgb(242, 100, 100)" });
  });

  test.each(["#123456", "#fff", "rgb(1, 2, 3)", "rgba(0 0 0 / 0.5)"])("leaves the good colour %s alone", (value) => {
    expect(theme({ primary: value, secondary: value })).toMatchObject({ primary: value, secondary: value });
  });

  test("keeps only the palette pairs whose two colours are good", () => {
    const palette = [["#111111", "url(http://tracker.example/c.png)"], ["#222222", "#333333"], ["url(http://tracker.example/c.png)", "#444444"]];
    expect(theme({ palette }).palette).toEqual([["#222222", "#333333"]]);
    expect(theme({ palette: [palette[0], palette[2]] }).palette).toEqual(emptyResume().theme.palette);
  });

  test("keeps only the good colours in a template's saved look", () => {
    const styles = { classic: { primary: "url(http://tracker.example/c.png)", secondary: "#444444", size: "large" }, ledger: { primary: "red" } };
    expect(theme({ template: "rail", styledFor: "rail", styles }).styles).toEqual({ classic: { secondary: "#444444", size: "large" } });
  });
});

describe("hostile and oversized files", async () => {
  const { normalizeResume, LIMITS } = await import("./model");
  const { applyCard } = await import("./deal");
  const { normalizeStyles } = await import("./styles");

  it.each(["constructor", "__proto__", "toString", "hasOwnProperty", "valueOf"])("a mode or template named %s is dropped, not a crash", (name) => {
    const r = normalizeResume({ mode: name, theme: { styles: { [name]: { primary: "#112233" } }, styledFor: name, template: name } });
    expect(r.mode).toBe("professional");
    expect(r.theme.styles).toEqual({});
    expect(normalizeStyles({ [name]: { primary: "#112233" } })).toEqual({});
    expect(applyCard(r, { template: name })).toBe(r);
  });

  it("caps entries, roles, tags, custom sections, palette pairs and field length", () => {
    const entry = { postname: "A", roles: Array.from({ length: LIMITS.roles + 50 }, () => ({ postname: "r" })) };
    const r = normalizeResume({
      experience: Array.from({ length: LIMITS.entries + 50 }, () => entry),
      skills: Array.from({ length: LIMITS.tags + 50 }, (_, i) => "s" + i),
      interests: ["x".repeat(LIMITS.tag + 50)],
      custom: Array.from({ length: LIMITS.custom + 20 }, (_, i) => ({ id: `custom-${i}`, title: "t", entries: [] })),
      info: { name: "n".repeat(LIMITS.text + 10) },
      theme: { palette: Array.from({ length: LIMITS.palette + 20 }, () => ["#111111", "#222222"]) },
    });
    expect(r.experience).toHaveLength(LIMITS.entries);
    expect(r.experience[0].roles).toHaveLength(LIMITS.roles);
    expect(r.skills).toHaveLength(LIMITS.tags);
    expect(r.interests[0]).toHaveLength(LIMITS.tag);
    expect(r.custom).toHaveLength(LIMITS.custom);
    expect(r.info.name).toHaveLength(LIMITS.text);
    expect(r.theme.palette).toHaveLength(LIMITS.palette);
  });

  it("keeps an ordinary embedded photo (well over the text limit) and drops an oversized one", () => {
    const photo = "data:image/png;base64," + "A".repeat(LIMITS.text * 3);
    expect(normalizeResume({ info: { photourl: photo } }).info.photourl).toBe(photo);
    expect(normalizeResume({ info: { photourl: "data:image/png;base64," + "A".repeat(LIMITS.photo) } }).info.photourl).toBe("");
  });

  // Each line of a description is a list item on the page. 20,000 characters of "a\n" made 10,000
  // of them in one field, and a share link of 1,700 characters froze the reader's tab for a minute.
  describe("lines", () => {
    const lines = (n) => Array.from({ length: n }, (_, i) => `line ${i}`).join("\n");
    const count = (text) => text.split("\n").length;
    const hostile = () => ({
      experience: Array.from({ length: 32 }, () => ({ postname: "Dev", expdesc: "a\n".repeat(10000) })),
      letter: { body: "p\n\n".repeat(7000) },
    });

    it("cuts the 10,000-line field to the limit, and the resume to its total, in well under a second", () => {
      const t = performance.now();
      const r = normalizeResume(hostile());
      expect(performance.now() - t).toBeLessThan(1000);
      for (const e of r.experience) expect(count(e.expdesc)).toBeLessThanOrEqual(LIMITS.lines);
      expect(count(r.letter.body)).toBeLessThanOrEqual(LIMITS.lines);
      const all = JSON.stringify(r).split("\\n").length;
      expect(all).toBeLessThanOrEqual(LIMITS.resumeLines + 500);
    });

    it("never cuts a long real resume", () => {
      const e = { postname: "Dev", expdesc: lines(20) };
      const raw = { experience: Array.from({ length: 12 }, () => e), projects: Array.from({ length: 12 }, () => ({ name: "p", desc: lines(15) })), letter: { body: lines(60) } };
      const r = normalizeResume(raw);
      expect(r.experience.map((x) => x.expdesc)).toEqual(raw.experience.map((x) => x.expdesc));
      expect(r.projects[11].desc).toBe(lines(15));
      expect(r.letter.body).toBe(lines(60));
    });

    it("never cuts a long real resume when it is read back from this browser's own storage", () => {
      const store = new Map([["resume:v2", JSON.stringify({ experience: [{ postname: "Dev", expdesc: lines(150) }], letter: { body: lines(400) } })]]);
      const storage = { getItem: (k) => store.get(k) ?? null };
      const r = loadResume(storage, "resume:v2");
      expect(r.experience[0].expdesc).toBe(lines(150));
      expect(r.letter.body).toBe(lines(400));
      // A file or link from someone else is still cut.
      expect(count(normalizeResume({ experience: [{ expdesc: lines(150) }] }).experience[0].expdesc)).toBe(LIMITS.lines);
    });

    it("caps the earlier roles in the whole resume, so 100 jobs of 30 roles stay quick to draw", () => {
      const job = { postname: "Dev", roles: Array.from({ length: 30 }, (_, i) => ({ title: `Role ${i}`, desc: "x" })) };
      const raw = { experience: Array.from({ length: 100 }, () => job) };
      const total = (r) => r.experience.reduce((n, e) => n + (e.roles?.length ?? 0), 0);
      expect(total(normalizeResume(raw))).toBeLessThanOrEqual(LIMITS.resumeRoles);
      // A real resume (twenty jobs, a few roles each) is kept whole, and this browser's own storage is never cut.
      const real = { experience: Array.from({ length: 20 }, () => ({ postname: "Dev", roles: job.roles.slice(0, 4) })) };
      expect(total(normalizeResume(real))).toBe(80);
    });

    it("keeps the first lines, not the last", () => {
      expect(normalizeResume({ experience: [{ expdesc: lines(500) }] }).experience[0].expdesc.startsWith("line 0\nline 1\n")).toBe(true);
    });
  });
});
