import { describe, expect, it } from "vitest";
import { analyze, atsCheck, expectedContent, flat } from "../lib/ats.js";
import { exampleText, EXAMPLE_MODES } from "../lib/examples.js";
import { parseResumeText } from "../lib/resume-file.js";

const { resume } = parseResumeText(await exampleText("professional"));
const statusOf = (result, id) => result.checks.find((c) => c.id === id)?.status;

// A clean text layer for the example, built from what the page should say.
function cleanText(r) {
  const out = [r.info.name, r.info.subtitle, r.info.email, r.info.contact, r.info.address, r.info.linkedin];
  for (const s of expectedContent(r)) {
    out.push(s.heading.toUpperCase(), ...(s.tags ?? []));
    for (const e of s.entries) out.push(e.title, e.org, e.dates.join(" – "), ...e.bullets);
  }
  return out.filter(Boolean).join("\n");
}
const base = { fonts: ["InstrumentSans-Regular"], pageCount: 1 };

describe("ATS analysis (on given text)", () => {
  it("passes a clean text layer", () => {
    const result = analyze(resume, { ...base, pages: [cleanText(resume)] });
    expect(result.summary.fail).toBe(0);
    expect(result.ok).toBe(true);
  });

  it("warns about dates a parser can't place, but not the end-of-role word", () => {
    const edited = { ...resume, experience: resume.experience.map((e, i) => (i === 0 ? { ...e, from: "03/22", to: "Present" } : { ...e, from: "Summer", to: "2019" })) };
    const result = analyze(edited, { ...base, pages: [cleanText(edited)] });
    const dates = result.checks.find((c) => c.id === "dates");
    expect(dates.status).toBe("warn");
    expect(dates.detail).toContain('"03/22"');
    expect(dates.detail).toContain('"Summer"');
    expect(dates.detail).not.toContain("Present");
    expect(statusOf(analyze(resume, { ...base, pages: [cleanText(resume)] }), "dates")).toBeUndefined();
  });

  it("takes the end-of-role word as the page's language writes it, whole or short", () => {
    const arabic = { ...resume, theme: { ...resume.theme, language: "ar" } };
    for (const to of ["الآن", "حتى الآن", "Present"]) {
      const edited = { ...arabic, experience: arabic.experience.map((e, i) => (i === 0 ? { ...e, to } : e)) };
      expect(statusOf(analyze(edited, { ...base, pages: [cleanText(edited)] }), "dates")).toBeUndefined();
    }
  });

  it("warns when something comes before the name", () => {
    const pages = [`Page 1 of 2\n${cleanText(resume)}`];
    expect(statusOf(analyze(resume, { ...base, pages }), "name-first")).toBe("warn");
    expect(statusOf(analyze(resume, { ...base, pages: [cleanText(resume)] }), "name-first")).toBeUndefined();
  });

  it("fails letter-spaced headings", () => {
    const pages = [cleanText(resume).replace("EXPERIENCE", "E X P E R I E N C E")];
    const result = analyze(resume, { ...base, pages });
    expect(statusOf(result, "headings")).toBe("fail");
    expect(result.checks.find((c) => c.id === "headings").detail).toContain("Experience");
  });

  it("fails when bullets come out after the next job", () => {
    const bullet = "Replaced a quarterly roadmap with six-week bets reviewed against usage data.";
    const pages = [cleanText(resume).replace(`${bullet}\n`, "") + `\n${bullet}`];
    expect(statusOf(analyze(resume, { ...base, pages }), "order")).toBe("fail");
  });

  it("fails lost content and contact details, and broken characters", () => {
    const pages = [cleanText(resume).replace("Cut failed payments", "").replace(resume.info.email, "maya at example") + "�"];
    const result = analyze(resume, { ...base, pages });
    expect(statusOf(result, "content")).toBe("fail");
    expect(statusOf(result, "contact")).toBe("fail");
    expect(statusOf(result, "characters")).toBe("fail");
  });

  it("warns, rather than fails, when a long word is split across two lines", () => {
    const copy = structuredClone(resume);
    copy.achievements = ["Winner, Internationalisierungsverantwortlicher hackathon 2023"];
    copy.sections.added = [...copy.sections.added, "achievements"];
    const pages = [cleanText(copy).replace("Internationalisierungsverantwortlicher", "Internationalisierungsverantwor\ntlicher")];
    const result = analyze(copy, { ...base, pages });
    expect(statusOf(result, "content")).toBe("pass");
    expect(statusOf(result, "split")).toBe("warn");
    expect(result.checks.find((c) => c.id === "split").detail).toContain("Internationalisierungsverantwortlicher");
  });

  it("warns when a link's address never reaches the PDF text, and not when it does", () => {
    const copy = structuredClone(resume);
    copy.projects = [{ name: "tracelite", link: "https://github.com/sam/tracelite", tech: "Go", desc: "See [my write-up](https://blog.example.dev/post) for more." }];
    const result = analyze(copy, { ...base, pages: [cleanText(copy)] });
    const links = result.checks.find((c) => c.id === "links");
    expect(links.status).toBe("warn");
    expect(links.detail).toContain("github.com/sam/tracelite");
    expect(links.detail).toContain("blog.example.dev/post");
    expect(result.ok).toBe(true); // a warning, not a failure

    // The address is in the text, and the link text names its site: nothing to say.
    copy.projects[0].desc = "See [blog.example.dev](https://blog.example.dev/post) for more.";
    const printed = cleanText(copy) + "\ngithub.com/sam/tracelite";
    expect(analyze(copy, { ...base, pages: [printed] }).checks.find((c) => c.id === "links")).toBeUndefined();
  });

  it("warns about theme colours that are weak on white, with a fix, and stays quiet for the built-in palettes", () => {
    expect(analyze(resume, { ...base, pages: [cleanText(resume)] }).checks.find((c) => c.id === "contrast")).toBeUndefined();
    const pale = { ...resume, theme: { ...resume.theme, primary: "#f4a261", secondary: "#e9f5ff" } };
    const result = analyze(pale, { ...base, pages: [cleanText(pale)] });
    const contrast = result.checks.find((c) => c.id === "contrast");
    expect(contrast.status).toBe("warn");
    expect(contrast.detail).toMatch(/primary \(name, headings\) #f4a261: \d\.\d : 1, needs 4\.5 : 1/);
    expect(contrast.fix).toMatch(/primary #[0-9a-f]{6}/);
    expect(result.ok).toBe(true);
  });

  it("warns about length and substituted fonts", () => {
    const result = analyze(resume, { pages: [cleanText(resume)], fonts: ["DejaVuSans"], pageCount: 3 });
    expect(statusOf(result, "length")).toBe("warn");
    expect(statusOf(result, "fonts")).toBe("warn");
    expect(result.ok).toBe(true); // warnings, not failures
  });

  it("matches keywords as whole words, ignoring case", () => {
    const result = analyze(resume, { ...base, pages: [cleanText(resume)] }, { keywords: ["sql", "Payments", "Java"] });
    expect(result.checks.find((c) => c.id === "keywords").detail).toBe("Missing: Java.");
  });

  it("compares text the way a parser does", () => {
    expect(flat("Cut **31%**  of\nfailed – payments’")).toBe("cut 31% of failed - payments'");
    // Zero-width joiners are invisible: a PDF's text often has none.
    expect(flat("مهارت\u200cها")).toBe(flat("مهارتها"));
  });
});

describe.each(EXAMPLE_MODES)("ATS check of the %s example (printed)", (mode) => {
  it("reads cleanly", async () => {
    const { resume: r } = parseResumeText(await exampleText(mode));
    const result = await atsCheck(r);
    expect(result.checks.filter((c) => c.status === "fail")).toEqual([]);
    expect(result.pages).toBe(1);
  });
});

describe("earlier roles at one company", () => {
  it("expects each role on the page with the company, as its own entry", () => {
    const r = parseResumeText(
      JSON.stringify({
        experience: [
          { postname: "Lead", company: "Acme", from: "2023", to: "Present", expdesc: "Led",
            roles: [{ postname: "Engineer", from: "2021", to: "2023", expdesc: "Built" }, { postname: "" }] },
        ],
      })
    ).resume;
    const exp = expectedContent(r).find((s) => s.id === "experience");
    expect(exp.entries).toEqual([
      { title: "Lead", org: "Acme", dates: ["2023", "Present"], bullets: ["Led"] },
      { title: "Engineer", org: "Acme", dates: ["2021", "2023"], bullets: ["Built"] },
    ]);
  });
});

describe("entries typed without a title", () => {
  // The page prints such an entry under the line below its title (entries.js), so the
  // check has to expect it there, or it never notices the entry missing from the PDF.
  it("expects them as the page prints them", () => {
    const r = parseResumeText(
      JSON.stringify({
        experience: [
          { postname: "", company: "Acme", from: "2021", to: "2023", expdesc: "Shipped billing",
            roles: [{ postname: "", from: "2019", to: "2021", expdesc: "Built the queue" }] },
          { postname: "", company: "", expdesc: "Career break to care for family" },
        ],
        education: [{ school: "", course: "BSc Physics", from: "2015", to: "2018" }],
        languages: [{ name: "", level: "Fluent" }],
        projects: [{ name: "", tech: "Rust", desc: "A small search engine" }],
      })
    ).resume;
    const of = (id) => expectedContent(r).find((s) => s.id === id)?.entries;
    expect(of("experience")).toEqual([
      { title: "Acme", org: "", dates: ["2021", "2023"], bullets: ["Shipped billing"] },
      { title: "Acme", org: "", dates: ["2019", "2021"], bullets: ["Built the queue"] },
      { title: "", org: "", dates: [], bullets: ["Career break to care for family"] },
    ]);
    expect(of("education")).toEqual([{ title: "BSc Physics", org: "", dates: ["2015", "2018"], bullets: [] }]);
    expect(of("projects")).toEqual([{ title: "", org: "Rust", dates: [], bullets: ["A small search engine"] }]);
    expect(of("languages")).toEqual([{ title: "Fluent", org: "", dates: [], bullets: [] }]);
  });

  it("fails when such an entry's lines are missing from the PDF text", () => {
    const r = parseResumeText(JSON.stringify({ info: { name: "Ana Diaz" }, experience: [{ postname: "", company: "Acme", from: "2021", to: "2023", expdesc: "Shipped billing" }] })).resume;
    const text = cleanText(r).replace("Shipped billing", "");
    expect(statusOf(analyze(r, { ...base, pages: [text] }), "content")).toBe("fail");
  });
});

// Arabic headings and Arabic text on a mirrored page: a parser must still get
// the name first and each job's lines in order, with dates, emails and links intact.
describe.each(EXAMPLE_MODES)("ATS check of the %s example printed right to left (printed)", (mode) => {
  it("reads in order, in Arabic", async () => {
    const { resume: r } = parseResumeText(await exampleText(mode));
    r.theme.language = "ar";
    r.info.subtitle = "مهندسة برمجيات";
    const job = r.experience.find((e) => e.postname) ?? r.projects.find((e) => e.projectName);
    if (job?.expdesc) job.expdesc = "قادت فريقًا من 5 مهندسين\nخفّضت زمن الاستجابة بنسبة 40%";
    const result = await atsCheck(r);
    expect(result.checks.filter((c) => c.status === "fail")).toEqual([]);
  });
});
