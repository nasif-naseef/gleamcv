// @vitest-environment node
import { describe, expect, it } from "vitest";
import * as docx from "docx";
import { strFromU8, unzipSync } from "fflate"; // docx's own zip library
import { normalizeResume } from "./model";
import { docxBuffer, hexColor } from "./docx";

const resume = (extra = {}) =>
  normalizeResume({
    mode: "professional",
    info: { name: "Ada Lovelace", subtitle: "Engineer", userdesc: "I build **engines**.", email: "ada@example.com", github: "github.com/ada" },
    experience: [{ postname: "Lead", company: "Analytical Co", from: "2020", to: "Present", expdesc: "Shipped it\nGrew team" }],
    skills: ["Maths", "Code"],
    achievements: ["Won a [prize](https://p.org)"],
    education: [{ school: "Uni", course: "Maths", from: "2014", to: "2018", ach: "" }],
    theme: { primary: "#34678c", fontFamily: "Georgia" },
    ...extra,
  });

const unpack = async (r) => {
  const files = unzipSync(new Uint8Array(await docxBuffer(r, docx)));
  return { files, xml: strFromU8(files["word/document.xml"]), styles: strFromU8(files["word/styles.xml"]) };
};
const text = (xml) => [...xml.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map((m) => m[1]).join("");

describe("hexColor", () => {
  it("reads hex and rgb", () => {
    expect(hexColor("#34678c")).toBe("34678C");
    expect(hexColor("#abc")).toBe("AABBCC");
    expect(hexColor("rgb(242, 100, 100)")).toBe("F26464");
    expect(hexColor("teal")).toBeUndefined();
  });
});

describe("docxBuffer", () => {
  it("is a Word file with the resume's text, headings and bullet lists", async () => {
    const { files, xml, styles } = await unpack(resume());
    expect(files["word/numbering.xml"]).toBeDefined();
    const body = text(xml);
    for (const s of ["Ada Lovelace", "Engineer", "ada@example.com", "https://github.com/ada", "Experience", "Lead", "Analytical Co", "2020 – Present", "Shipped it", "Maths, Code", "prize (https://p.org)"])
      expect(body).toContain(s);
    expect(xml).toContain('w:val="Title"');
    expect(xml).toContain('w:val="Heading1"');
    expect(xml).toContain('w:val="Heading2"');
    expect((xml.match(/<w:numPr>/g) ?? []).length).toBe(3); // two experience bullets, one achievement
    expect(styles).toContain("Georgia");
    expect(styles).toContain("34678C");
    expect(xml).toContain('w:w="11906"'); // A4
  });

  it("keeps the section order, hidden sections and page language", async () => {
    const { xml } = await unpack(resume({ sections: { order: ["skills", "experience"], hidden: ["education"] }, theme: { language: "de" } }));
    const body = text(xml);
    expect(body.indexOf("Kenntnisse")).toBeLessThan(body.indexOf("Berufserfahrung"));
    expect(body).not.toContain("Uni");
    expect(body).toContain("2020 – heute");
  });

  it("uses Letter paper when the theme asks for it", async () => {
    const r = resume();
    r.theme.paper = "letter";
    expect((await unpack(r)).xml).toContain('w:w="12240"');
  });
});

describe("links in Word", () => {
  it("keeps only http, https, mailto and tel links, as the printed page does", async () => {
    const r = resume({
      info: { name: "Ada", userdesc: "[a](javascript:alert(1)) [b](file:///C:/x) [c](ms-msdt:/id) [d](https://ok.example) [e](mailto:a@b.co)" },
      projects: [{ name: "P", link: "file:///C:/x", tech: "", desc: "" }, { name: "Q", link: "javascript:alert(3)", tech: "", desc: "" }, { name: "R", link: "ok.example/r", tech: "", desc: "" }],
      certificates: [{ name: "C", link: "ms-msdt:/id", certified: "", desc: "" }],
    });
    const { files } = await unpack(r);
    const rels = strFromU8(files["word/_rels/document.xml.rels"]);
    const targets = [...rels.matchAll(/Target="([^"]+)"[^>]*TargetMode="External"/g)].map((m) => m[1]);
    expect(targets.sort()).toEqual(["https://ok.example", "https://ok.example/r", "https://p.org", "mailto:a@b.co"].sort());
  });
});

describe("entries typed without a title", () => {
  it("prints a job with a company but no title, and keeps a minus sign in a bullet", async () => {
    const r = resume({
      experience: [
        { postname: "", company: "Acme", from: "2020", to: "2022", expdesc: "-30% load time" },
        { postname: "", company: "", from: "", to: "", expdesc: "" },
      ],
    });
    const { xml } = await unpack(r);
    expect(text(xml)).toContain("Acme");
    expect(text(xml)).toContain("-30% load time");
  });
});

describe("right-to-left pages in Word", () => {
  it("sets paragraph direction and the language for Arabic and Hebrew", async () => {
    for (const [language, tag] of [["ar", "ar-SA"], ["he", "he-IL"]]) {
      const { xml, styles } = await unpack(resume({ theme: { language } }));
      expect(xml).toContain("<w:bidi");
      expect(xml).toContain("<w:rtl");
      expect(styles).toContain(tag);
    }
    expect((await unpack(resume())).xml).not.toContain("<w:bidi");
  });
});
