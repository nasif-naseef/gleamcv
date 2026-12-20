// Bringing in an old resume from a PDF, through the screen, in the real browser. jsdom has no pdf.js, so the
// app's own tests read PDFs below the screen and the screen with LinkedIn files; this is the one place the
// two meet: the PDF reader, its worker and the checking screen, all from the built site, with no request
// leaving it. The PDF is drawn here from the proof set's invented people (app/src/import/fixtures).
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { start, visitor } from "./harness.js";
import { see } from "./see.js";
import { activeResume, stage } from "./steps.js";
import { onecolumn } from "../app/src/import/fixtures/pdf.js";
import { person } from "../app/src/import/fixtures/people.js";

let env;
beforeAll(async () => (env = await start()));
afterAll(() => env?.stop());

const maya = person("maya");

describe.each(["desktop", "phone"])("bringing in a PDF, %s", (size) => {
  test("a one-column PDF is read on the device, checked part by part and put on the page", async () => {
    const { bytes } = await onecolumn(maya);
    const v = await visitor(env, { size });
    const page = await v.open("/");
    await page.waitForURL("**/welcome/");
    await page.getByRole("link", { name: "Start my resume" }).first().click();
    await page.getByRole("button", { name: /Bring in an old resume/ }).click();
    await page.getByRole("heading", { name: "Bring in an old resume" }).waitFor();

    await page.getByLabel("Choose a file to bring in").setInputFiles({ name: "maya.pdf", mimeType: "application/pdf", buffer: Buffer.from(bytes) });
    await page.getByRole("heading", { name: "Here\u2019s what we found" }).waitFor();
    await see.text(page.locator("body"), "From maya.pdf, read on this device");
    await expect.poll(() => page.getByLabel("Your name").inputValue(), { timeout: 15_000 }).toBe(maya.name);

    // Confirm every part, one step at a time, as a person would (a job is a step of its own). The last
    // press ("Finish", or "Looks right" when nothing was left unplaced) leaves the checking screen.
    // Read in one go in the page, so a step that goes away between two reads is never waited on.
    const where = () => page.evaluate(() => {
      const step = document.querySelector(".import-step h2");
      return step ? `${step.textContent}|${document.body.innerText.match(/\d+ of \d+ checked/)?.[0] ?? ""}` : null;
    });
    const next = page.getByRole("button", { name: /^\s*(Looks right|Finish)\s*$/ });
    for (let i = 0; i < 40; i++) {
      const before = await where();
      if (before === null) break;
      // The screen may be on its way out after the last press: wait for it to go, or for the next step.
      if (!(await next.isVisible())) {
        await expect.poll(async () => (await where()) !== before || (await next.isVisible())).toBe(true);
        continue;
      }
      await next.click();
      await expect.poll(where).not.toBe(before);
    }
    await expect.poll(() => page.getByRole("heading", { name: "Here\u2019s what we found" }).count()).toBe(0);

    // What the PDF said is on the page and saved: the name, each job with its company, and a bullet.
    await expect.poll(async () => (await activeResume(page))?.experience?.length ?? 0, { timeout: 15_000 }).toBe(maya.jobs.length);
    const r = await activeResume(page);
    expect(r.info.name).toBe(maya.name);
    expect(r.info.email).toBe(maya.email);
    expect(r.experience.map((e) => [e.postname, e.company])).toEqual(maya.jobs.map((j) => [j.title, j.company]));
    expect(r.experience[0].expdesc).toContain("Cut failed payments by 31%");
    expect(r.education[0].school).toBe(maya.education[0].school);
    await see.text(stage(page), "Ledgerline");
    expect(v.problems).toEqual([]);
    await v.close();
  });
});
