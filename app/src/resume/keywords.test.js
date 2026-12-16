import { describe, expect, it } from "vitest";
import { adTerms, matchTerms, resumeText } from "./keywords";
import { normalizeResume } from "./model";

const ad = `Senior Data Engineer

We are looking for an engineer to join our data team. You will build pipelines with Python, Spark and Airflow on AWS.
Experience with Kafka and PostgreSQL is a plus. You will own data quality, data contracts and data tooling.
Nice to have: Node.js, TypeScript, dbt, C++. We value teamwork. The pipeline runs daily; pipelines matter.`;

describe("job ad terms", () => {
  const terms = adTerms(ad);
  const names = terms.filter((t) => t.kind === "name").map((t) => t.term);

  it("finds tools, products and acronyms, whatever their spelling", () => {
    expect(names).toEqual(expect.arrayContaining(["Python", "Spark", "Airflow", "AWS", "Kafka", "PostgreSQL", "Node.js", "TypeScript", "C++"]));
    // A tool written in lowercase (dbt, npm) looks like any ordinary word, so it isn't found.
    expect(names).not.toContain("dbt");
  });

  it("leaves out the sentence-opening words, filler and plain numbers", () => {
    for (const w of ["We", "You", "Experience", "Nice", "Senior", "The", "teamwork"]) expect(names).not.toContain(w);
    expect(terms.map((t) => t.term)).not.toContain("2");
  });

  it("adds plain words the ad keeps coming back to, in lowercase, and skips ordinary ones", () => {
    const words = terms.filter((t) => t.kind === "word");
    expect(words.map((w) => w.term)).toContain("data");
    expect(words.find((w) => w.term === "data").count).toBeGreaterThanOrEqual(4);
    expect(words.map((w) => w.term)).not.toContain("team"); // filler
  });

  it("handles empty and odd input", () => {
    expect(adTerms("")).toEqual([]);
    expect(adTerms(undefined)).toEqual([]);
    expect(adTerms("12 34 !!! ???")).toEqual([]);
  });
});

describe("matching a resume against the terms", () => {
  const resume = normalizeResume({
    info: { name: "Jane", subtitle: "Data Engineer", userdesc: "Pipelines in **Python** and Spark." },
    experience: [{ postname: "Engineer", company: "Acme", expdesc: "Moved jobs to Airflow on AWS\nCut load time with Kafka" }],
    skills: ["TypeScript", "Postgres"],
    theme: { primary: "#000000" },
    letter: { body: "Mentions Node.js here, but it isn't on the resume page" },
  });

  it("reads everything the resume prints, and nothing it doesn't", () => {
    const text = resumeText(resume);
    expect(text).toContain("Airflow");
    expect(text).toContain("TypeScript");
    expect(text).not.toContain("Node.js"); // the cover letter isn't the resume
  });

  it("marks each term found or missing, whole words only", () => {
    const { terms, found, total } = matchTerms(adTerms(ad), resume);
    const status = Object.fromEntries(terms.map((t) => [t.term, t.found]));
    expect(status).toMatchObject({ Python: true, Spark: true, Airflow: true, AWS: true, Kafka: true, TypeScript: true });
    expect(status).toMatchObject({ PostgreSQL: false, "Node.js": false, "C++": false }); // "Postgres" isn't "PostgreSQL"
    expect(found).toBe(terms.filter((t) => t.found).length);
    expect(total).toBe(terms.length);
  });

  it("doesn't match inside longer words", () => {
    const r = normalizeResume({ info: { userdesc: "Worked with Javascript and C#" } });
    const { terms } = matchTerms([{ term: "Java", count: 1, kind: "name" }, { term: "C", count: 1, kind: "name" }, { term: "C#", count: 1, kind: "name" }], r);
    expect(terms.map((t) => t.found)).toEqual([false, false, true]);
  });
});

import { adTermsInfo, stripPrefixes } from "./keywords";

const names = (text) => adTerms(text).filter((t) => t.kind === "name").map((t) => t.term);

describe("tool lists and odd spellings", () => {
  it("reads a bulleted stack", () => {
    expect(names("Tech stack:\n- Python\n- Kafka\n- Postgres")).toEqual(expect.arrayContaining(["Python", "Kafka", "Postgres"]));
    expect(names("Requirements\n- Kubernetes\n- Terraform and Docker")).toEqual(expect.arrayContaining(["Kubernetes", "Terraform", "Docker"]));
    expect(names("Python\nKafka\nPostgres")).toEqual(expect.arrayContaining(["Python", "Kafka", "Postgres"]));
  });
  it("doesn't turn every bullet into a name", () => {
    expect(names("What you will do\n- Leadership\n- Mentoring\n\nWe offer a great team.")).toEqual([]);
  });
  it("finds plural and hyphenated acronyms", () => {
    expect(names("We track KPIs and OKRs, and handle PCI-DSS audits.")).toEqual(expect.arrayContaining(["KPIs", "OKRs", "PCI-DSS"]));
  });
  it("keeps .NET and CI/CD whole and doesn't find .NET in ASP.NET", () => {
    const ad = "You know .NET, UI/UX, TCP/IP, ASP.NET and CI/CD. See https://x.example/Jobs/12 and pay 90k/yr.";
    const n = names(ad);
    expect(n).toEqual(expect.arrayContaining([".NET", "UI/UX", "TCP/IP", "ASP.NET", "CI/CD"]));
    for (const bad of ["NET", "CI", "CD", "UI", "UX", "IP", "TCP"]) expect(n).not.toContain(bad);
    const r = normalizeResume({ info: { name: "A", userdesc: "I know ASP.NET and CI/CD" } });
    const { terms } = matchTerms(adTerms(ad), r);
    const status = Object.fromEntries(terms.map((t) => [t.term, t.found]));
    expect(status).toMatchObject({ ".NET": false, "ASP.NET": true, "CI/CD": true, "UI/UX": false });
  });
  it("says when it cut names off, keeping the first ones listed on ties", () => {
    const list = Array.from({ length: 50 }, (_, i) => `Tool${String.fromCharCode(65 + (i % 26))}${i}x`).join(", ");
    const info = adTermsInfo(list, { maxNames: 40 });
    expect(info).toMatchObject({ truncated: true, omitted: 10 });
    expect(info.terms[0].term).toBe("ToolA0x");
  });
  it("does not read the photo's data address as words", () => {
    const r = normalizeResume({ info: { name: "A", photourl: "data:image/png;base64,iVBORw0KGgo=" }, skills: ["x"] });
    expect(resumeText(r)).not.toMatch(/base64/);
  });
});

describe("other languages", () => {
  const de = `Wir suchen Sie als Entwickler. Ihre Aufgaben sind die Entwicklung unserer Plattform. Sie bringen Erfahrung mit Java und Python mit. Ihr Profil: Sie sind teamfähig. Unser Unternehmen bietet Arbeitszeiten und Teil eines Teams. Unser Unternehmen ist Teil der Gruppe. Das Unternehmen sucht Mitarbeiter, die eine Aufgabe oder einen Teil übernehmen. Unternehmen Unternehmen`;
  it("doesn't list ordinary German words as skills", () => {
    const info = adTermsInfo(de);
    expect(info.language).toBe("de");
    const t = info.terms.map((x) => x.term);
    expect(t).toEqual(expect.arrayContaining(["Java", "Python"]));
    for (const w of ["Sie", "Ihre", "Aufgaben", "Teil", "Unternehmen", "eine", "sind", "Erfahrung", "Profil"]) expect(t).not.toContain(w);
  });
  it("keeps a German ad's tools, also at the end of a sentence, and drops its ordinary nouns", () => {
    const one = adTermsInfo("Wir suchen Python Entwickler. Erfahrung mit Terraform. Kenntnisse in Python.");
    expect(one.language).toBe("de");
    expect(one.terms.map((x) => x.term)).toEqual(expect.arrayContaining(["Python", "Terraform"]));
    const two = adTerms("Erfahrung mit Kubernetes und Terraform. Kenntnisse in Python. Wir bieten Gehalt, Urlaub und Homeoffice.").map((x) => x.term);
    expect(two).toEqual(expect.arrayContaining(["Kubernetes", "Terraform", "Python"]));
    for (const w of ["Gehalt", "Urlaub", "Homeoffice"]) expect(two).not.toContain(w);
    expect(adTerms("Berufserfahrung\nTeamfähigkeit\nKommunikationsstärke\nWeiterbildung\nBetriebsrente").map((x) => x.term)).toEqual([]);
  });
  it("doesn't list 'para' from a Spanish ad", () => {
    const es = "Buscamos un equipo para trabajar con Kafka. Experiencia con los datos para la empresa, con una oferta para todos los que sean más que buenos. Se pide para el puesto.";
    const t = adTerms(es).map((x) => x.term);
    expect(t).toContain("Kafka");
    expect(t).not.toContain("para");
  });
  it("strips an attached Arabic or Hebrew 'and' or 'in' from a name", () => {
    expect(stripPrefixes("Kafka وKubernetes وPostgreSQL ו-PostgreSQL ב-Python")).toBe("Kafka Kubernetes PostgreSQL PostgreSQL Python");
    expect(names("Tools: Kafka وKubernetes وPostgreSQL Python وTerraform")).toEqual(expect.arrayContaining(["Kafka", "Kubernetes", "PostgreSQL", "Terraform"]));
    expect(names("מחפשים ניסיון ב-Python ו-PostgreSQL ב-AWS")).toEqual(expect.arrayContaining(["Python", "PostgreSQL", "AWS"]));
  });
  it("finds words in a Chinese, Japanese and Thai ad, and Latin names inside them", () => {
    const zh = "我们需要软件工程师，负责数据平台开发。数据平台需要使用Python和Kafka。软件工程师必须了解数据平台。";
    const terms = adTerms(zh);
    expect(terms.map((t) => t.term)).toEqual(expect.arrayContaining(["Python", "Kafka"]));
    expect(terms.length).toBeGreaterThan(2);
    const r = normalizeResume({ info: { name: "A", userdesc: "软件工程师，数据平台，Python" } });
    const found = Object.fromEntries(matchTerms(terms, r).terms.map((t) => [t.term, t.found]));
    expect(found.Python).toBe(true);
    expect(found.Kafka).toBe(false);
    expect(adTerms("ソフトウェアエンジニアを募集。ソフトウェアの経験。").map((t) => t.term)).toContain("ソフトウェア");
  });
});
