// Check, then save as PDF: the text is there, in order, and the page count matches the screen.
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { countPdfPages, extractText } from "../engine/lib/text.js";
import { start, visitor } from "./harness.js";
import { see } from "./see.js";
import { catchPrint, example, previewPages, printedPdf, saveAsPdf, seed, tool } from "./steps.js";

let env;
beforeAll(async () => (env = await start()));
afterAll(() => env?.stop());

// The example, with enough jobs to run onto more pages.
const long = () => {
  const resume = example();
  const jobs = resume.experience;
  resume.experience = Array.from({ length: 6 }, (_, i) => jobs.map((j) => ({ ...j, company: `${j.company} ${i + 1}` }))).flat();
  return resume;
};

describe.each(["desktop", "phone"])("print, %s", (size) => {
  const run = async (resume, paper) => {
    const v = await visitor(env, { size });
    await catchPrint(v.context);
    await seed(v.context, paper ? { ...resume, theme: { paper } } : resume);
    const page = await v.open("/");
    await page.waitForSelector(".page-count", { state: "attached" });
    return { v, page };
  };

  test("the check shows, then the PDF has the text in order and the screen's page count", async () => {
    const resume = example();
    const { v, page } = await run(resume);
    await expect.poll(() => previewPages(page)).toBe(1);
    await tool(page, "Save as PDF");
    // The check comes first and names what is fine.
    await see.visible(page.getByRole("heading", { level: 1, name: /Ready to save|to fix/ }));
    await see.visible(page.getByRole("heading", { level: 2, name: "Good to go" }));
    await page.getByRole("main", { name: "Editor" }).getByRole("button", { name: "Save as PDF" }).click();
    await page.waitForFunction(() => window.__printed, null, { timeout: 15_000 });
    const printed = await page.evaluate(() => window.__printed);
    expect(printed.title).toBe(resume.info.name);
    await see.visible(page.getByRole("heading", { level: 1, name: "Nice. What next?" }));

    const pdf = await printedPdf(v.context, env.server.origin, printed);
    expect(await countPdfPages(pdf)).toBe(await previewPages(page));
    const text = (await extractText(pdf)).pages.join("\n").toLowerCase();
    // Reading order: the head, then the sections in the order the page shows them.
    const at = [resume.info.name, resume.info.subtitle, "Experience", resume.experience[0].company, resume.experience[1].company, "Skills", "Education", resume.education[0].school].map((t) => [t, text.indexOf(t.toLowerCase())]);
    for (const [t, i] of at) expect(i, `"${t}" is in the PDF`).toBeGreaterThanOrEqual(0);
    expect(at.map(([, i]) => i)).toEqual([...at.map(([, i]) => i)].sort((a, b) => a - b));
    expect(v.problems).toEqual([]);
    await v.close();
  });

  test.each([["a4"], ["letter"]])("a long resume on %s prints as many pages as the screen counts", async (paper) => {
    const resume = long();
    const { v, page } = await run(resume, paper);
    await expect.poll(() => previewPages(page)).toBeGreaterThan(1);
    const onScreen = await previewPages(page);
    const printed = await saveAsPdf(page);
    const pdf = await printedPdf(v.context, env.server.origin, printed);
    expect(await countPdfPages(pdf)).toBe(onScreen);
    const text = (await extractText(pdf)).pages.join("\n").toLowerCase();
    expect(text.indexOf(resume.experience[0].company.toLowerCase())).toBeLessThan(text.lastIndexOf(resume.experience.at(-1).company.toLowerCase()));
    for (const job of resume.experience.slice(0, 3)) expect(text).toContain(job.postname.toLowerCase());
    expect(v.problems).toEqual([]);
    await v.close();
  });
});
