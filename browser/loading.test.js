// A file of the app that does not arrive (the network switched mid-load, or a new version replaced
// it) must not leave a blank page: the app loads again by itself once, then says so with a button.
import { afterAll, beforeAll, expect, test } from "vitest";
import { start, visitor } from "./harness.js";
import { see } from "./see.js";
import { example, section, seed, stage, tool } from "./steps.js";

let env;
beforeAll(async () => (env = await start()));
afterAll(() => env?.stop());

const ENTRY = /\/assets\/(main|index|app)-[^/]*\.js$/;
const EDITOR = /\/assets\/EditorRoot-[^/]*\.js$/;
const LOOK = /\/assets\/look-[^/]*\.js$/;
const failing = (page) => page.getByRole("alert").filter({ hasText: "did not load" });

async function visit(pattern, times) {
  const v = await visitor(env, { serviceWorkers: "block" });
  await seed(v.context, { ...example(), info: { ...example().info, name: "Ada Quill" } });
  let dropped = 0;
  await v.context.route(pattern, (route) => (dropped < times ? (dropped++, route.abort()) : route.continue()));
  return { v, dropped: () => dropped, mend: () => v.context.unroute(pattern) };
}

test.each([["the app's first file", ENTRY], ["the editor", EDITOR]])("%s fails once: the app loads again by itself", async (_, pattern) => {
  const { v, dropped } = await visit(pattern, 1);
  const page = await v.open("/");
  await see.text(stage(page), "Ada Quill");
  expect(dropped()).toBe(1);
  await v.close();
});

test.each([["the app's first file", ENTRY], ["the editor", EDITOR]])("%s keeps failing: the page says so, and the button loads it again", async (_, pattern) => {
  const { v, mend } = await visit(pattern, Infinity);
  const page = await v.open("/");
  await see.visible(failing(page));
  await mend();
  await page.getByRole("button", { name: "Load again" }).click();
  await see.text(stage(page), "Ada Quill");
  await v.close();
});

test("one screen does not load: the rest of the editor stays, and says so", async () => {
  const { v, mend } = await visit(LOOK, Infinity);
  const page = await v.open("/");
  await tool(page, "Look");
  await see.visible(failing(page));
  await see.text(stage(page), "Ada Quill");
  // Another screen still opens.
  await section(page, "About you").click();
  await see.value(page.getByLabel("Your name"), "Ada Quill");
  await tool(page, "Look");
  await mend();
  await page.getByRole("button", { name: "Load again" }).click();
  await see.hidden(failing(page));
  await see.text(stage(page), "Ada Quill");
  await v.close();
});
