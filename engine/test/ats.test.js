// The printed PDF must read cleanly to an applicant tracking system's parser.
// These extract the text layer with pdf.js (pdftotext agreed when these limits
// were set) and check what a parser needs: headings as whole words, and each
// job's bullets under that job, in every audience mode.
import { describe, expect, it } from "vitest";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readResumeFile } from "../lib/resume-file.js";
import { render } from "../lib/render.js";
import { extractText } from "../lib/text.js";

const { resume: seed } = await readResumeFile(new URL("./fixtures/seed.json", import.meta.url).pathname);
const resume = {
  ...seed,
  experience: [
    {
      ...seed.experience[0],
      company: "Northwind",
      expdesc: "Led the billing rewrite.\nCut invoice failures by 40%.",
      roles: [{ postname: "Billing Analyst", from: "2017", to: "2019", expdesc: "Reconciled the ledgers." }],
    },
    { ...seed.experience[1], company: "Contoso", expdesc: "Built internal tools used by 300 staff." },
  ],
};

// Prints the resume and returns its text, one line per array item.
async function printedLines(mode, template = "auto") {
  const dir = mkdtempSync(join(tmpdir(), "shortlist-ats-"));
  try {
    const out = join(dir, "cv.pdf");
    expect((await render({ ...resume, mode, theme: { ...resume.theme, template } }, { out })).match).toBe(true);
    return (await extractText(readFileSync(out))).pages.join("\n").split("\n");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// Each mode with its default template, then every other template once.
describe.each([
  ["student", "auto"],
  ["professional", "auto"],
  ["developer", "auto"],
  ["professional", "timetable"],
  ["professional", "label"],
  ["professional", "steno"],
  ["professional", "classic"],
  ["professional", "banner"],
  ["professional", "ledger"],
  ["professional", "boxed"],
  ["professional", "accent"],
  ["professional", "sidebar"],
])("%s mode with the %s template, as an ATS reads it", (mode, template) => {
  it("keeps headings and the job title as whole words, and bullets under their job", async () => {
    const lines = await printedLines(mode, template);
    const text = lines.join("\n");

    // Wide letter-spacing extracts as "E X P E R I E N C E"; see .r-role in resumestyling.css.
    for (const heading of ["Experience", "Education", "Skills", "Projects"]) {
      expect(text, `"${heading}" should extract as one word`).toMatch(new RegExp(`\\b${heading}\\b`, "i"));
    }
    expect(text).toMatch(/\bsenior software engineer\b/i);

    // A positioned <li> is painted last, which moved every bullet to the end of the text.
    const at = (needle) => lines.findIndex((line) => line.includes(needle));
    expect(at("Northwind")).toBeGreaterThan(-1);
    expect(at("Northwind")).toBeLessThan(at("Led the billing rewrite."));
    expect(at("Cut invoice failures by 40%.")).toBeLessThan(at("Billing Analyst"));
    // An earlier role at the same company prints the company again, after its
    // title and before its bullets, so a parser ties the role to Northwind.
    const second = lines.findIndex((line, i) => i > at("Billing Analyst") && line.includes("Northwind"));
    expect(second).toBeGreaterThan(at("Billing Analyst"));
    expect(second).toBeLessThan(at("Reconciled the ledgers."));
    expect(at("Reconciled the ledgers.")).toBeLessThan(at("Contoso"));
    expect(at("Contoso")).toBeLessThan(at("Built internal tools used by 300 staff."));
  });
});
