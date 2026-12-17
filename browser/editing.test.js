// Moving about while writing: jump between sections, reorder jobs, remove one and take it back,
// then change the look and undo it with one press.
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { start, visitor } from "./harness.js";
import { see } from "./see.js";
import { activeResume, section, stage, tool, writeAbout, writeJob } from "./steps.js";

let env;
beforeAll(async () => (env = await start()));
afterAll(() => env?.stop());

const jobs = async (page) => (await activeResume(page)).experience.map((j) => j.postname);
const order = async (page, first, second) => {
  const text = await stage(page).innerText();
  return text.indexOf(first) < text.indexOf(second);
};

describe.each(["desktop", "phone"])("writing, %s", (size) => {
  test("jump between sections, reorder jobs, remove one and bring it back", async () => {
    const v = await visitor(env, { size });
    const page = await v.open("/?start");
    await page.getByRole("button", { name: /My next job/ }).click();
    await writeAbout(page, "Ada Quill", "Engineer");
    await writeJob(page, "Platform Engineer", "Northwind");
    await page.getByRole("button", { name: "Add another job" }).click();
    await page.getByLabel("Job title").fill("Data Analyst");
    await page.getByLabel("Company").fill("Acme");
    await see.that(() => jobs(page), ["Platform Engineer", "Data Analyst"]);

    // Jump: each place on the bar opens its own screen, and the bar says where you are.
    for (const [place, heading] of [
      ["Skills", /skills|good at/i],
      ["Education", /school|study|education|learn/i],
      ["About you", /who are you/i],
      ["Experience", /difference/i],
    ]) {
      await section(page, place).click();
      await expect.poll(() => section(page, place).getAttribute("aria-current")).toBe("page");
      await see.visible(page.getByRole("heading", { level: 1, name: heading }));
    }

    // Reorder: the second job moves up, in the saved resume and on the page.
    expect(await order(page, "Platform Engineer", "Data Analyst")).toBe(true);
    await page.getByRole("button", { name: /^Data Analyst/ }).click();
    await page.getByRole("button", { name: "Move up" }).click();
    await see.that(() => jobs(page), ["Data Analyst", "Platform Engineer"]);
    await expect.poll(() => order(page, "Data Analyst", "Platform Engineer")).toBe(true);

    // Delete, then undo from the notice.
    await page.getByRole("button", { name: "Remove this job" }).click();
    await see.that(() => jobs(page), ["Platform Engineer"]);
    const notice = page.getByRole("status").filter({ hasText: "Job removed" });
    await see.visible(notice);
    await page.getByRole("button", { name: "Undo" }).click();
    await see.that(() => jobs(page), ["Data Analyst", "Platform Engineer"]);
    await see.text(stage(page), "Data Analyst");
    expect(v.problems).toEqual([]);
    await v.close();
  });

  describe("the look", () => {
    // What a reader of the page sees of the look: the name's font, its colour, the template's own mark.
    const looks = (page) =>
      stage(page)
        .getByRole("heading", { level: 1 })
        .evaluate((h) => {
          const style = getComputedStyle(h);
          const root = h.closest("[class*=resume]") ?? h;
          return { font: style.fontFamily, size: style.fontSize, colour: style.color, shape: root.className, gap: getComputedStyle(root).getPropertyValue("--spacing") };
        });
    const change = async (page) => {
      await page.getByRole("radio", { name: /Masthead/ }).click();
      await page.getByRole("button", { name: "Green", exact: true }).click();
      // The fonts on offer belong to the template: take one that is not in use.
      await page.getByRole("radiogroup", { name: "Font" }).locator('[role=radio][aria-checked=false]').first().click();
      await page.getByRole("radio", { name: "Roomy" }).click();
    };
    const open = async (page) => {
      await tool(page, "Look");
      await page.getByRole("heading", { level: 1, name: "Choose a look" }).waitFor();
    };
    const setup = async () => {
      const v = await visitor(env, { size });
      const page = await v.open("/?start");
      await page.getByRole("button", { name: /My next job/ }).click();
      await writeAbout(page, "Ada Quill", "Engineer");
      await writeJob(page, "Platform Engineer", "Northwind");
      await see.that(async () => (await activeResume(page)).experience[0].company, "Northwind");
      return { v, page };
    };

    test("template, colour, font and spacing change, and one undo returns to the first look", async () => {
      const { v, page } = await setup();
      const first = (await activeResume(page)).theme;
      const firstLook = await looks(page);
      await open(page);
      await change(page);
      const changed = (await activeResume(page)).theme;
      expect(changed.template).not.toBe(first.template);
      expect(changed.primary).not.toBe(first.primary);
      expect(changed.fontFamily).not.toBe(first.fontFamily);
      expect(changed.spacing).toBe("relaxed");
      expect(await looks(page)).not.toEqual(firstLook);

      // Done says the look changed and offers one Undo.
      await page.getByRole("button", { name: "Done" }).click();
      await see.visible(page.getByRole("status").filter({ hasText: "Look changed." }));
      await page.getByRole("button", { name: "Undo" }).click();
      await see.that(async () => (await activeResume(page)).theme, first);
      await expect.poll(() => looks(page)).toEqual(firstLook);
      expect(v.problems).toEqual([]);
      await v.close();
    });

    test("Back to how it was returns to the first look without leaving the screen", async () => {
      const { v, page } = await setup();
      const first = (await activeResume(page)).theme;
      await open(page);
      await change(page);
      await page.getByRole("button", { name: "Back to how it was" }).click();
      await see.that(async () => (await activeResume(page)).theme, first);
      await see.hidden(page.getByRole("button", { name: "Back to how it was" }));
      expect(v.problems).toEqual([]);
      await v.close();
    });
  });
});
