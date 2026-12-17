// What keeps work from being lost: a second tab asks before it overwrites, and a full device
// shows its notice while every word typed stays on the page and in a backup file.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { start, visitor } from "./harness.js";
import { see } from "./see.js";
import { activeResume, example, section, seed, stage, startFromLanding, writeAbout } from "./steps.js";

let env;
beforeAll(async () => (env = await start()));
afterAll(() => env?.stop());

const name = (page) => page.getByLabel("Your name");
const storedName = async (page) => (await activeResume(page))?.info?.name;

describe.each(["desktop", "phone"])("keeping work safe, %s", (size) => {
  const twoTabs = async () => {
    const v = await visitor(env, { size });
    await seed(v.context, { ...example(), info: { ...example().info, name: "Ada Quill" } });
    const a = await v.open("/");
    await section(a, "About you").click();
    await see.value(name(a), "Ada Quill");
    const b = await v.open("/");
    await section(b, "About you").click();
    await see.value(name(b), "Ada Quill");
    // The second tab saves a newer copy.
    await name(b).fill("Ada Newer");
    await see.that(() => storedName(b), "Ada Newer");
    return { v, a, b };
  };
  const notice = (page) => page.getByText("This resume was changed in another tab");

  test("a second tab asks before it overwrites, and 'Load the newer one' takes the other tab's copy", async () => {
    const { v, a } = await twoTabs();
    await see.visible(notice(a));
    // Typing here does not overwrite the newer copy.
    await name(a).fill("Ada Older");
    await see.visible(notice(a));
    expect(await storedName(a)).toBe("Ada Newer");
    await a.getByRole("button", { name: "Load the newer one" }).click();
    await see.value(name(a), "Ada Newer");
    await see.hidden(notice(a));
    await see.text(stage(a), "Ada Newer");
    // Saving works again from here.
    await name(a).fill("Ada Newest");
    await see.that(() => storedName(a), "Ada Newest");
    expect(v.problems).toEqual([]);
    await v.close();
  });

  test("'Keep mine' saves this tab's copy over the other", async () => {
    const { v, a } = await twoTabs();
    await see.visible(notice(a));
    await name(a).fill("Ada Mine");
    await a.getByRole("button", { name: "Keep mine" }).click();
    await see.hidden(notice(a));
    await name(a).fill("Ada Mine Again");
    await see.that(() => storedName(a), "Ada Mine Again");
    expect(v.problems).toEqual([]);
    await v.close();
  });

  test("a full device shows the notice and loses nothing", async () => {
    const v = await visitor(env, { size });
    const page = await v.open("/");
    await page.waitForURL("**/welcome/");
    await startFromLanding(page);
    await writeAbout(page, "Ada Quill", "Engineer");
    await see.that(() => storedName(page), "Ada Quill");

    // The device runs out of room: every write to storage is refused.
    await page.evaluate(() => {
      Storage.prototype.setItem = function () {
        throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
      };
    });
    await name(page).fill("Ada Quill, Staff Engineer");
    await see.visible(page.getByText("This device has no room left to save your work"));
    // Nothing is lost: the field and the page keep what was typed, and storage keeps the last good copy.
    await see.value(name(page), "Ada Quill, Staff Engineer");
    await see.text(stage(page), "Ada Quill, Staff Engineer");
    expect(await storedName(page)).toBe("Ada Quill");

    // A backup file holds the latest words.
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Save a backup now" }).click();
    const file = JSON.parse(readFileSync(await (await download).path(), "utf8"));
    expect(file.resume.info.name).toBe("Ada Quill, Staff Engineer");
    expect(v.problems.filter((p) => !/quota/i.test(p))).toEqual([]);
    await v.close();
  });
});
