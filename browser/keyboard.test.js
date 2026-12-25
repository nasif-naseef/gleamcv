// The whole first path with the keyboard only: from the landing page to a name and a job on the
// page. At every stop focus is on something, in view, and drawn; Enter and Tab are the only keys
// that move (typing aside).
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { start, visitor } from "./harness.js";
import { see } from "./see.js";
import { activeResume, example, focusState, section, seed, stage, tabTo } from "./steps.js";

let env;
beforeAll(async () => (env = await start()));
afterAll(() => env?.stop());

describe.each(["desktop", "phone"])("keyboard only, %s", (size) => {
  test("landing page, start, who it is for, a name and a job, with focus always visible", async () => {
    const v = await visitor(env, { size });
    const page = await v.open("/");
    await page.waitForURL("**/welcome/");
    const stops = [];
    const go = async (match, options) => {
      const found = await tabTo(page, match, options);
      stops.push(...found);
      for (const stop of found) {
        expect(stop.lost, `focus was lost after ${stops.map((s) => s.name).join(" > ")}`).toBe(false);
        expect(stop.ring, `no visible focus on "${stop.name}"`).toBe(true);
        expect(stop.inView, `"${stop.name}" is out of view`).toBe(true);
        expect(stop.same, `"${stop.name}" lost focus when it was checked`).toBe(true);
      }
    };

    await go("Start my resume");
    await page.keyboard.press("Enter");
    await see.url(page, /\?start$/);
    // A new page load starts at the top of the page: the next Tab is the first stop.
    await see.visible(page.getByRole("heading", { level: 1, name: "What is this resume for?" }));

    await go(/^My next job/);
    await page.keyboard.press("Enter");
    // Moving to another screen inside the editor puts focus on that screen's heading.
    await expect.poll(() => focusState(page)).toMatchObject({ lost: false, tag: "h1", name: expect.stringMatching(/who are you/i) });

    await go("Your name");
    await page.keyboard.type("Ada Quill");
    await go("What do you do?");
    await page.keyboard.type("Engineer");

    // On to the next screen with its own button, then the first job.
    await go(/^Experience/, { limit: 40 });
    await page.keyboard.press("Enter");
    await expect.poll(() => focusState(page)).toMatchObject({ lost: false, tag: "h1", name: "Where have you made a difference?" });
    await go("Job title");
    await page.keyboard.type("Platform Engineer");
    await go("Company");
    await page.keyboard.type("Northwind");

    await see.text(stage(page), "Ada Quill");
    await see.text(stage(page), "Platform Engineer");
    await see.text(stage(page), "Northwind");
    await see.that(async () => (await activeResume(page)).experience[0].company, "Northwind");
    // Focus is still on the field being typed in.
    expect(await focusState(page)).toMatchObject({ lost: false, tag: "input" });
    expect(v.problems).toEqual([]);
    await v.close();
  });

  test("Your changes: from the top bar to Undo on one of your own changes, with no AI change waiting", async () => {
    const v = await visitor(env, { size });
    const resume = example();
    await seed(v.context, resume);
    const page = await v.open("/");
    await see.visible(stage(page).getByRole("heading", { level: 1 }));
    // A change to take back (the typing is not what this test is about).
    await section(page, "About you").click();
    await page.getByLabel("Your name").fill("Ada Quill");
    await see.that(async () => (await activeResume(page)).info.name, "Ada Quill");

    // From the field, back to the save status, which is the way to Your changes.
    const check = (found) => {
      for (const stop of found) {
        expect(stop.ring, `no visible focus on "${stop.name}"`).toBe(true);
        expect(stop.inView, `"${stop.name}" is out of view`).toBe(true);
      }
    };
    check(await tabTo(page, /\. Your changes$/, { back: true }));
    await page.keyboard.press("Enter");
    await expect.poll(() => focusState(page)).toMatchObject({ lost: false, tag: "h1", name: "Your changes" });
    await see.visible(page.getByRole("list", { name: "Your changes" }));
    check(await tabTo(page, /^Undo your change: About you/));
    await page.keyboard.press("Enter");
    await see.that(async () => (await activeResume(page)).info.name, resume.info.name);
    await see.text(stage(page), resume.info.name);
    // Nothing left to undo: it says so, and focus is not lost.
    await see.visible(page.getByText("No changes yet", { exact: false }));
    expect(await focusState(page)).toMatchObject({ lost: false });
    expect(v.problems).toEqual([]);
    await v.close();
  });
});
