// A share link made before this release opens the page, stores nothing, and is added only
// when the reader asks to make a copy. The links are made here the way 0.1.x made them
// (app/src/resume/share.js): "1" + deflated JSON, or "0" + plain JSON, in the part after #r=.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { deflateRawSync } from "node:zlib";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { start, visitor } from "./harness.js";
import { see } from "./see.js";
import { activeResume, saved, stage } from "./steps.js";
import { ROOT } from "./site.js";

let env;
beforeAll(async () => (env = await start()));
afterAll(() => env?.stop());

const url64 = (bytes) => Buffer.from(bytes).toString("base64url");
const linkFor = (version, kind) => {
  const { exportedAt, ...backup } = JSON.parse(readFileSync(join(ROOT, "browser/fixtures", `resume-${version}.json`), "utf8"));
  const json = JSON.stringify(backup);
  const packed = kind === "deflate" ? `1${url64(deflateRawSync(Buffer.from(json)))}` : `0${url64(Buffer.from(json))}`;
  return { hash: `#r=${packed}`, backup };
};
const resumeKeys = (keys) => keys.filter((k) => /^(resume|resumes|jobs):/.test(k));

describe.each(["desktop", "phone"])("old share links, %s", (size) => {
  test.each([
    ["0.1.0", "plain", "ledger"],
    ["0.1.1", "deflate", "sidebar"],
    ["0.1.2", "deflate", "timetable"],
  ])("a link from %s (%s) opens, stores nothing, and a copy is added on request", async (version, kind, template) => {
    const { hash, backup } = linkFor(version, kind);
    const v = await visitor(env, { size });
    const page = await v.open(`/${hash}`);
    const sheet = page.getByRole("main", { name: "Shared resume" });
    await see.text(sheet, backup.resume.info.name);
    await see.visible(sheet.locator(`.resume--${template}`));
    await see.text(page.getByRole("status").filter({ hasText: "Nothing is stored" }), "Nothing is stored unless you make a copy");
    expect(resumeKeys((await saved(page)).keys)).toEqual([]);

    // Looking again, from a reload, still stores nothing.
    await page.reload();
    await see.text(sheet, backup.resume.info.name);
    expect(resumeKeys((await saved(page)).keys)).toEqual([]);

    await page.getByRole("button", { name: "Make a copy to edit" }).click();
    await see.visible(stage(page));
    await see.that(async () => (await activeResume(page))?.info?.name, backup.resume.info.name);
    expect((await activeResume(page)).theme.template).toBe(template);
    expect(page.url()).not.toContain("#r=");
    expect(v.problems).toEqual([]);
    await v.close();
  });

  test("a damaged link says so and stores nothing", async () => {
    const v = await visitor(env, { size });
    const page = await v.open("/#r=1not-a-resume");
    await see.text(page.getByRole("status").filter({ hasText: /link|resume/i }), "link");
    expect(resumeKeys((await saved(page)).keys)).toEqual([]);
    expect(v.problems).toEqual([]);
    await v.close();
  });
});
