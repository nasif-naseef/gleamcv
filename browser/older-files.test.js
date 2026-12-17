// Files saved by older versions open, and keep the template they were made with.
// browser/fixtures/resume-0.1.N.json are written by hand in the shape the 0.1.N editor saved (theme template,
// colours, paper). They are not copies of files that editor wrote: the example files tagged 0.1.N carry no theme.
// The shape follows the old code (styledFor, activeIndex); the older twelve templates have kept their names.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { start, visitor } from "./harness.js";
import { see } from "./see.js";
import { activeResume, example, saved, seed, stage, tool } from "./steps.js";
import { ROOT } from "./site.js";

let env;
beforeAll(async () => (env = await start()));
afterAll(() => env?.stop());

const FILES = [
  ["0.1.0", "ledger"],
  ["0.1.1", "sidebar"],
  ["0.1.2", "timetable"],
];
const fixture = (version) => join(ROOT, "browser/fixtures", `resume-${version}.json`);

describe.each(["desktop", "phone"])("older resume files, %s", (size) => {
  test.each(FILES)("a file from %s opens and keeps its template (%s)", async (version, template) => {
    const file = JSON.parse(readFileSync(fixture(version), "utf8"));
    const v = await visitor(env, { size });
    await seed(v.context, example("professional")); // someone with a resume of their own already
    const page = await v.open("/");
    await see.visible(stage(page).getByRole("heading", { level: 1 }));
    const before = await saved(page);

    await page.getByRole("button", { name: /Your resumes$/ }).click();
    await page.getByLabel("Open a resume backup file").setInputFiles(fixture(version));

    // It opens as a new resume, on the page, in its own template.
    await see.text(stage(page), file.resume.info.name);
    await see.visible(stage(page).locator(`.resume--${template}`));
    const after = await saved(page);
    expect(after.index.items.length).toBe((before.index?.items.length ?? 1) + 1);
    expect((await activeResume(page)).theme.template).toBe(template);
    expect((await activeResume(page)).info.name).toBe(file.resume.info.name);
    // The resume that was there is still there, untouched.
    expect(after.resumes.main).toEqual(before.resumes.main);
    expect(after.index.active).not.toBe("main");

    // Its template can be changed and changed back.
    await tool(page, "Look");
    await page.getByRole("heading", { level: 1, name: "Choose a look" }).waitFor();
    await page.getByRole("radio", { name: "All", exact: true }).click();
    await page.getByRole("radio", { name: /Masthead/ }).click();
    await see.that(async () => (await activeResume(page)).theme.template, "masthead");
    await page.getByRole("button", { name: "Back to how it was" }).click();
    await see.that(async () => (await activeResume(page)).theme.template, template);
    expect(v.problems).toEqual([]);
    await v.close();
  });
});
