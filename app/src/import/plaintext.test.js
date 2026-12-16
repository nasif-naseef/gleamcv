import { describe, expect, it } from "vitest";
import { strToU8 } from "fflate";
import { readFiles } from "./readFile.js";
import { readText } from "./readText.js";
import { understand } from "./understand.js";

const RESUME = `Maya Okafor
Product Manager
maya.okafor@example.com | +44 20 7946 0000 | London, UK

Summary
Product manager with seven years in business payments.

Experience
Senior Product Manager    Apr 2022 - Present
Ledgerline
- Own invoicing for business customers.
- Cut failed payments by launching smart retries.

Product Manager    Jun 2019 - Mar 2022
Tillpoint
- Launched self-serve onboarding.

Education
BSc Economics    2014 - 2017
University of Leeds

Skills
SQL, Roadmapping, Experiment design
`;

describe("reading a plain text resume", () => {
  it("makes lines with bullets, gaps and the date kept apart from the title", () => {
    const doc = readText(RESUME);
    expect(doc.kind).toBe("text");
    const job = doc.lines.find((l) => l.text.startsWith("Senior Product Manager"));
    expect(job.parts).toEqual(["Senior Product Manager", "Apr 2022 - Present"]);
    expect(doc.lines.find((l) => l.text.startsWith("Own invoicing")).bullet).toBe(true);
    expect(doc.lines.find((l) => l.text === "Product Manager Jun 2019 - Mar 2022").gap).toBeGreaterThan(2);
  });

  it("is understood as the same parts a Word file gives", () => {
    const result = understand(readText(RESUME));
    const ids = result.parts.map((p) => p.id);
    expect(ids).toEqual(expect.arrayContaining(["contact", "experience", "education"]));
    const jobs = result.parts.find((p) => p.id === "experience").entries;
    expect(jobs).toHaveLength(2);
    expect(jobs[0].fields).toMatchObject({ postname: "Senior Product Manager", company: "Ledgerline", from: "Apr 2022", to: "Present" });
    expect(result.parts.find((p) => p.id === "contact").info.name).toBe("Maya Okafor");
  });

  it("is chosen by a .txt name, or by a nameless file that is all text, and not for pictures", async () => {
    expect((await readFiles([{ name: "cv.txt", bytes: strToU8(RESUME) }])).kind).toBe("text");
    expect((await readFiles([{ name: "resume", bytes: strToU8(RESUME) }])).kind).toBe("text");
    await expect(readFiles([{ name: "photo.png", bytes: strToU8(RESUME) }])).rejects.toMatchObject({ code: "wrong-type" });
    await expect(readFiles([{ name: "x", bytes: new Uint8Array([1, 2, 3, 0, 5]) }])).rejects.toMatchObject({ code: "wrong-type" });
  });

  it("says plainly when there is nothing in it", () => {
    expect(() => readText("  \n\n ")).toThrow(/no resume text/);
  });
});
