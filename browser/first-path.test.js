// A first visit, from the landing page to a name and a job on the page, and a return visit.
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { start, visitor } from "./harness.js";
import { see } from "./see.js";
import { activeResume, saved, seed, section, startFromLanding, writeAbout, writeJob } from "./steps.js";

let env;
beforeAll(async () => (env = await start()));
afterAll(() => env?.stop());

describe.each(["desktop", "phone"])("first visit, %s", (size) => {
  test("lands on the landing page, then start, who it is for, a name and a job on the page", async () => {
    const v = await visitor(env, { size });
    const page = await v.open("/");
    await page.waitForURL("**/welcome/");
    await see.text(page.getByRole("heading", { level: 1 }), "best light");
    // Nothing is stored just by looking.
    expect((await saved(page)).keys.filter((k) => k.startsWith("resume"))).toEqual([]);

    await startFromLanding(page);
    expect(page.url()).toBe(`${env.server.origin}/`);
    await writeAbout(page, "Ada Quill", "Engineer");
    await writeJob(page, "Platform Engineer", "Northwind");

    // The page shows them, in the page and not only in the form.
    const paper = page.getByRole("region", { name: "Your page" });
    await see.equals(paper.getByRole("heading", { level: 1 }), "Ada Quill");
    await see.text(paper, "Engineer");
    await see.text(paper, "Platform Engineer");
    await see.text(paper, "Northwind");
    const box = await paper.getByRole("heading", { level: 1 }).boundingBox();
    expect(box.width).toBeGreaterThan(0);

    // And it is saved on this device.
    await expect.poll(async () => (await activeResume(page))?.experience?.[0]?.postname).toBe("Platform Engineer");
    expect((await activeResume(page)).info.name).toBe("Ada Quill");
    // The page does not scroll sideways (on a phone, a page wider than the screen).
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    expect(v.problems).toEqual([]);
    await v.close();
  });

  test("a reload keeps it, and a saved resume opens the editor, not the landing page", async () => {
    const v = await visitor(env, { size });
    const page = await v.open("/?start");
    await page.getByRole("button", { name: /My next job/ }).click();
    await writeAbout(page, "Ada Quill", "Engineer");
    await writeJob(page, "Platform Engineer", "Northwind");
    await expect.poll(async () => (await activeResume(page))?.experience?.[0]?.company).toBe("Northwind");

    await page.reload();
    // The screen the person was on comes back with the page.
    await see.value(page.getByLabel("Job title"), "Platform Engineer");
    await see.text(page.getByRole("region", { name: "Your page" }), "Northwind");
    await section(page, "About you").click();
    await see.value(page.getByLabel("Your name"), "Ada Quill");

    // Back at the root address: no landing page for someone with saved work, and the
    // editor reopens on the screen they were last on.
    await page.goto(`${env.server.origin}/`);
    await see.text(page.getByRole("heading", { level: 1, name: "Where have you made a difference?" }), "difference");
    await see.text(page.getByRole("region", { name: "Your page" }), "Ada Quill");
    expect(new URL(page.url()).pathname).toBe("/");
    expect(v.problems).toEqual([]);
    await v.close();
  });

  test("the privacy and landing pages open without the editor", async () => {
    const v = await visitor(env, { size });
    const page = await v.open("/welcome/privacy");
    await see.text(page.getByRole("heading", { level: 1 }), "Privacy");
    expect(v.problems).toEqual([]);
    await v.close();
  });
});
