import { describe, expect, it } from "vitest";
import { formatDate, fromJsonResume, isJsonResume, isoDate, toJsonResume } from "./jsonresume";
import { normalizeResume, emptyResume } from "./model";
import { parseBackup } from "./library";

// A JSON Resume file using most of the schema (jsonresume.org, v1).
const sample = {
  $schema: "https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json",
  basics: {
    name: "Ana Costa",
    label: "Data Engineer",
    email: "ana@example.com",
    phone: "+351 900 000 000",
    url: "https://ana.example.dev",
    summary: "Builds data pipelines that people trust.",
    image: "https://example.com/photo.jpg",
    location: { city: "Porto", region: "Norte", countryCode: "PT" },
    profiles: [
      { network: "GitHub", username: "anacosta" },
      { network: "LinkedIn", url: "https://www.linkedin.com/in/ana-costa" },
    ],
  },
  work: [
    {
      name: "Fieldwise",
      position: "Senior Data Engineer",
      startDate: "2021-03-01",
      summary: "Owns the ingestion platform.",
      highlights: ["Cut nightly load time from 6h to 40m", "Moved 200 jobs to Airflow"],
    },
    { name: "Northwind", position: "Data Engineer", startDate: "2018-09", endDate: "2021-02" },
  ],
  volunteer: [{ organization: "Code Club", position: "Mentor", startDate: "2019", endDate: "2020", summary: "Weekly sessions." }],
  education: [{ institution: "Universidade do Porto", area: "Informatics", studyType: "MSc", startDate: "2016", endDate: "2018", score: "18/20", courses: ["Databases", "Distributed Systems"] }],
  awards: [{ title: "Best paper", awarder: "DataConf", date: "2022-05-10", summary: "For the streaming joins paper." }],
  certificates: [{ name: "Professional Data Engineer", issuer: "Example Cloud", date: "2023-01", url: "https://example.com/cert" }],
  publications: [{ name: "Streaming joins at scale", publisher: "DataConf", releaseDate: "2022-05", url: "https://example.com/paper", summary: "Joins without the pain." }],
  skills: [{ name: "Data", keywords: ["SQL", "Spark"] }, { name: "Python" }],
  languages: [{ language: "Portuguese", fluency: "Native" }, { language: "English", fluency: "Fluent" }],
  interests: [{ name: "Climbing" }, { name: "Music", keywords: ["piano"] }],
  references: [{ name: "Rui Lopes", reference: "Ana made our data reliable." }],
  projects: [{ name: "pipecheck", url: "https://github.com/anacosta/pipecheck", description: "Lints Airflow DAGs.", keywords: ["Python", "Airflow"], highlights: ["300 stars"] }],
};

describe("JSON Resume import", () => {
  it("recognises JSON Resume files, and not Shortlist ones", () => {
    expect(isJsonResume(sample)).toBe(true);
    expect(isJsonResume({ basics: { name: "A" } })).toBe(true);
    expect(isJsonResume({ work: [] })).toBe(true);
    expect(isJsonResume(emptyResume())).toBe(false);
    expect(isJsonResume({ format: "shortlist", resume: emptyResume() })).toBe(false);
    expect(isJsonResume({ info: {}, basics: {} })).toBe(false);
    expect(isJsonResume(null)).toBe(false);
  });

  it("writes ISO dates the way the editor does", () => {
    expect(formatDate("2021-03-01")).toBe("Mar 2021");
    expect(formatDate("2021-12")).toBe("Dec 2021");
    expect(formatDate("2021")).toBe("2021");
    expect(formatDate("Summer 2020")).toBe("Summer 2020");
    expect(formatDate(undefined)).toBe("");
  });

  it("maps every section, and keeps facts that have no field of their own", () => {
    const r = normalizeResume(fromJsonResume(sample).resume);
    expect(r.info).toMatchObject({
      name: "Ana Costa",
      subtitle: "Data Engineer",
      userdesc: "Builds data pipelines that people trust.",
      contact: "+351 900 000 000",
      address: "Porto, Norte, PT",
      github: "https://github.com/anacosta",
      linkedin: "https://www.linkedin.com/in/ana-costa",
      portfolio: "https://ana.example.dev",
      photourl: "", // never a picture from another site
    });
    expect(r.experience[0]).toMatchObject({ postname: "Senior Data Engineer", company: "Fieldwise", from: "Mar 2021", to: "Present" });
    expect(r.experience[0].expdesc.split("\n")).toEqual(["Owns the ingestion platform.", "Cut nightly load time from 6h to 40m", "Moved 200 jobs to Airflow"]);
    expect(r.experience[1]).toMatchObject({ from: "Sep 2018", to: "Feb 2021" });
    expect(r.education[0]).toMatchObject({ school: "Universidade do Porto", course: "MSc, Informatics", ach: "Grade: 18/20\nCourses: Databases, Distributed Systems" });
    expect(r.volunteering[0]).toMatchObject({ role: "Mentor", org: "Code Club", from: "2019", to: "2020" });
    expect(r.projects[0]).toMatchObject({ name: "pipecheck", tech: "Python, Airflow", desc: "Lints Airflow DAGs.\n300 stars" });
    expect(r.certificates[0]).toMatchObject({ certified: "Example Cloud", link: "https://example.com/cert", desc: "Jan 2023" });
    expect(r.skills).toEqual(["Data: SQL, Spark", "Python"]);
    expect(r.interests).toEqual(["Climbing", "Music (piano)"]);
    expect(r.achievements).toEqual(["Best paper, DataConf, May 2022: For the streaming joins paper."]);
    expect(r.languages).toEqual([{ name: "Portuguese", level: "Native" }, { name: "English", level: "Fluent" }]);
    expect(r.references[0]).toMatchObject({ name: "Rui Lopes", relation: "Ana made our data reliable." });
    expect(r.custom[0]).toMatchObject({ title: "Publications", entries: [{ title: "Streaming joins at scale", subtitle: "DataConf", from: "May 2022" }] });
    // Optional sections with content are switched on, so nothing is hidden.
    expect(r.sections.added).toEqual(expect.arrayContaining(["languages", "volunteering", "interests", "references"]));
  });

  it("imports through the same door as a backup, and refuses an empty one", () => {
    const { resume, name } = parseBackup(JSON.stringify(sample));
    expect(resume.info.name).toBe("Ana Costa");
    expect(name).toBe("");
    expect(() => parseBackup(JSON.stringify({ basics: {} }))).toThrow(/no resume content/);
  });

  it("survives odd values without throwing", () => {
    const odd = { basics: { name: 5, profiles: "x", location: null }, work: [null, "x", { position: ["a"] }], skills: [{ keywords: "x" }] };
    expect(() => normalizeResume(fromJsonResume(odd).resume)).not.toThrow();
    expect(normalizeResume(fromJsonResume(odd).resume).info.name).toBe("5");
  });
});

describe("JSON Resume export", () => {
  it("writes dates as ISO where it can, and leaves free text alone", () => {
    expect(isoDate("Mar 2021")).toBe("2021-03");
    expect(isoDate("September 2019")).toBe("2019-09");
    expect(isoDate("2021")).toBe("2021");
    expect(isoDate("Summer 2022")).toBe("Summer 2022");
  });

  it("maps a resume to the schema, and leaves empty fields out", () => {
    const resume = normalizeResume({
      info: { name: "Sam Rivera", subtitle: "Backend Engineer", email: "sam@example.com", github: "https://github.com/sam" },
      experience: [{ postname: "Engineer", company: "Parcelhop", from: "Feb 2021", to: "Present", expdesc: "- Rebuilt routing\nCut latency by half" }],
      projects: [{ name: "tracelite", tech: "Go, OpenTelemetry", desc: "A collector." }],
      skills: ["Go", "Kafka"],
    });
    const out = toJsonResume(resume);
    expect(out.basics).toMatchObject({ name: "Sam Rivera", label: "Backend Engineer", profiles: [{ network: "GitHub", url: "https://github.com/sam" }] });
    expect(out.basics.phone).toBeUndefined();
    expect(out.work).toEqual([{ name: "Parcelhop", position: "Engineer", startDate: "2021-02", highlights: ["Rebuilt routing", "Cut latency by half"] }]);
    expect(out.projects[0]).toMatchObject({ keywords: ["Go", "OpenTelemetry"], description: "A collector." });
    expect(out.skills).toEqual([{ name: "Go" }, { name: "Kafka" }]);
    expect(out.volunteer).toBeUndefined();
  });

  it("round-trips: what goes out comes back in with its facts", () => {
    const first = normalizeResume(fromJsonResume(sample).resume);
    const back = normalizeResume(fromJsonResume(toJsonResume(first)).resume);
    expect(back.info.name).toBe(first.info.name);
    expect(back.info.github).toBe(first.info.github);
    expect(back.experience.map((e) => [e.postname, e.company, e.from, e.to])).toEqual(first.experience.map((e) => [e.postname, e.company, e.from, e.to]));
    expect(back.experience[0].expdesc).toBe(first.experience[0].expdesc);
    expect(back.skills).toEqual(first.skills);
    expect(back.languages).toEqual(first.languages);
    expect(back.projects[0].tech).toBe(first.projects[0].tech);
  });
});

describe("several roles at one company", () => {
  const acme = {
    postname: "Senior Engineer", company: "Acme", from: "Mar 2023", to: "Present", expdesc: "Led",
    roles: [{ postname: "Engineer", from: "Jan 2021", to: "Mar 2023", expdesc: "Built" }],
  };

  it("exports each role as its own work item with the company repeated", () => {
    const r = normalizeResume({ experience: [acme] });
    expect(toJsonResume(r).work).toEqual([
      { name: "Acme", position: "Senior Engineer", startDate: "2023-03", highlights: ["Led"] },
      { name: "Acme", position: "Engineer", startDate: "2021-01", endDate: "2023-03", highlights: ["Built"] },
    ]);
  });

  it("imports back-to-back jobs at the same company as one entry with roles", () => {
    const work = toJsonResume(normalizeResume({ experience: [acme, { postname: "Dev", company: "Beta" }] })).work;
    const { resume } = fromJsonResume({ work });
    const [first, second] = normalizeResume(resume).experience;
    expect(first).toEqual(acme);
    expect(second).toEqual({ postname: "Dev", company: "Beta", from: "", to: "", expdesc: "" });
  });

  it("keeps jobs apart when the company or location differs, or is blank", () => {
    const { resume } = fromJsonResume({
      work: [
        { name: "Acme", location: "Oslo", position: "A" },
        { name: "Acme", location: "Bergen", position: "B" },
        { position: "C" },
        { position: "D" },
      ],
    });
    expect(resume.experience.map((e) => e.postname)).toEqual(["A", "B", "C", "D"]);
  });
});

describe("JSON Resume out and back", () => {
  const mine = () =>
    normalizeResume({
      info: { name: "Lena", portfolio: "javascript:alert(1)", github: "github.com/lena" },
      experience: [{ postname: "Dev", company: "Acme", from: "Jan 2020", to: "" }],
      education: [{ school: "TU Berlin", course: "BSc", from: "2021", to: "", ach: "First-class honours" }],
      references: [{ name: "Sam", relation: "Boss", email: "sam@example.com", phone: "123" }],
      custom: [{ id: "custom-talks", title: "Talks", entries: [{ title: "A talk", subtitle: "", from: "May 2022", to: "", desc: "" }] }],
      letter: { body: "Hello there" },
      theme: { language: "de", template: "rail" },
    });

  it("brings back one-date entries, notes, reference contacts, custom sections and the look", () => {
    const original = mine();
    const back = normalizeResume(fromJsonResume(toJsonResume(original)).resume);
    expect(back.education[0]).toMatchObject({ from: "2021", to: "", ach: "First-class honours" });
    expect(back.experience[0].to).toBe("");
    expect(back.references[0]).toMatchObject({ email: "sam@example.com", phone: "123" });
    expect(back.custom[0].entries[0]).toMatchObject({ title: "A talk", from: "May 2022", to: "" });
    expect(back.letter.body).toBe("Hello there");
    expect(back.theme.language).toBe("de");
    expect(back.theme.template).toBe("rail");
  });

  it("still reads a missing end date from another tool as present", () => {
    const r = normalizeResume(fromJsonResume({ basics: { name: "A" }, work: [{ name: "X", position: "Y", startDate: "2020-01" }] }).resume);
    expect(r.experience[0].to).toBe("Present");
  });

  it("writes only links a browser may open", () => {
    const out = toJsonResume(mine());
    expect(out.basics.url).toBeUndefined();
    expect(out.basics.profiles).toEqual([{ network: "GitHub", url: "https://github.com/lena" }]);
  });

  it("writes the present word of any page language as no end date, and ISO dates for month names of any", () => {
    const r = normalizeResume({
      info: { name: "A" },
      experience: [
        { postname: "x", company: "c", from: "janv. 2021", to: "aujourd’hui" },
        { postname: "y", company: "d", from: "2021年1月", to: "至今" },
        { postname: "z", company: "e", from: "déc. 2019", to: "März 2020" },
        { postname: "w", company: "f", from: "04/2022", to: "heute" },
      ],
    });
    const work = toJsonResume(r).work;
    expect(work.map((w) => [w.startDate, w.endDate])).toEqual([["2021-01", undefined], ["2021-01", undefined], ["2019-12", "2020-03"], ["2022-04", undefined]]);
    expect(isoDate("Summer 2022")).toBe("Summer 2022");
    expect(isoDate("2021년 3월")).toBe("2021-03");
  });

  it("names every profile it could not place", () => {
    const data = {
      basics: {
        name: "A",
        url: "https://a.example",
        profiles: [
          { network: "GitHub", url: "https://github.com/a" },
          { network: "LinkedIn", url: "https://linkedin.com/in/a" },
          { network: "ORCID", url: "https://orcid.org/0000" },
          { network: "Mastodon", url: "https://m.example/@a" },
        ],
      },
    };
    const { resume, skipped } = fromJsonResume(data);
    expect(skipped).toEqual(["ORCID: https://orcid.org/0000", "Mastodon: https://m.example/@a"]);
    expect(resume.jsonResume.profiles).toHaveLength(2);
  });
});

describe("entries typed without a title", () => {
  it("exports a job that has a company but no title, and skips a blank card", () => {
    const r = normalizeResume({
      experience: [
        { postname: "", company: "Acme", from: "2020", to: "2022", expdesc: "-30% load time\n- Shipped it" },
        { postname: "", company: "", from: "", to: "", expdesc: "" },
      ],
      education: [{ school: "", course: "Maths", from: "", to: "", ach: "" }],
    });
    const json = toJsonResume(r);
    expect(json.work).toEqual([{ name: "Acme", startDate: "2020", endDate: "2022", highlights: ["-30% load time", "Shipped it"] }]);
    expect(json.education).toEqual([{ area: "Maths" }]);
  });

  // Every field of a JSON Resume work item is optional, so a card with only a description is kept as
  // { highlights } (no null name or position), and a reader of the file loses no text.
  it("keeps a card that is only a description as a work item with highlights alone", () => {
    const r = normalizeResume({ experience: [{ postname: "Analyst", company: "Northbank", expdesc: "Built reports" }, { postname: "", company: "", from: "", to: "", expdesc: "A note with nothing else" }] });
    expect(toJsonResume(r).work).toEqual([{ name: "Northbank", position: "Analyst", highlights: ["Built reports"] }, { highlights: ["A note with nothing else"] }]);
  });
});
