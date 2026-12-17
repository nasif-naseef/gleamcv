// After one visit the site works with no network: the editor, a saved resume, the landing page
// and the privacy page. Chrome is switched offline after the offline copy is ready.
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { start, visitor } from "./harness.js";
import { see } from "./see.js";
import { activeResume, section, stage, tool, writeAbout } from "./steps.js";

let env;
beforeAll(async () => (env = await start()));
afterAll(() => env?.stop());

// Waits until the page has an active worker that controls it, and the worker has put its files away.
const ready = (page) =>
  page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    await new Promise((done) => {
      if (navigator.serviceWorker.controller) return done();
      navigator.serviceWorker.addEventListener("controllerchange", done, { once: true });
    });
    const names = await caches.keys();
    const kept = await Promise.all(names.filter((n) => !n.endsWith("-meta")).map(async (n) => (await caches.open(n)).keys().then((k) => k.length)));
    return { state: registration.active?.state, files: Math.max(0, ...kept) };
  });

describe.each(["desktop", "phone"])("offline, %s", (size) => {
  test("after one visit the editor, a saved resume, the landing page and the privacy page open offline", async () => {
    const v = await visitor(env, { size });
    const page = await v.open("/?start");
    await page.getByRole("button", { name: /My next job/ }).click();
    await writeAbout(page, "Ada Quill", "Engineer");
    await see.that(async () => (await activeResume(page))?.info?.name, "Ada Quill");
    await expect.poll(async () => (await ready(page)).files, { timeout: 15_000 }).toBeGreaterThan(50);

    // The landing and privacy pages are NOT visited before going offline: the worker keeps any file a page
    // fetches, so a visit would put them in the cache and hide a page missing from the install list.
    const failed = [];
    // Going on to the next page cancels what the last one was still loading (its icon, say): not a missing file.
    page.on("requestfailed", (r) => r.failure()?.errorText !== "net::ERR_ABORTED" && failed.push(new URL(r.url()).pathname));
    await v.context.setOffline(true);

    // The privacy page, never opened before.
    await page.goto(`${env.server.origin}/welcome/privacy`);
    await see.text(page.getByRole("heading", { level: 1 }), "Privacy");
    // The landing page.
    await page.goto(`${env.server.origin}/welcome/`);
    await see.text(page.getByRole("heading", { level: 1 }), "best light");
    await see.visible(page.getByRole("link", { name: "Start my resume" }).first());
    // The editor, with the resume saved on this device, and writing still saves.
    await page.goto(`${env.server.origin}/`);
    await section(page, "About you").click();
    await see.value(page.getByLabel("Your name"), "Ada Quill");
    await page.getByLabel("Your name").fill("Ada Quill Offline");
    await see.that(async () => (await activeResume(page))?.info?.name, "Ada Quill Offline");
    await see.text(stage(page), "Ada Quill Offline");
    // Nothing the pages need was missing: only the worker's own update check and the live-session probe could not load.
    expect(failed.filter((p) => p !== "/sw.js" && !p.startsWith("/api/"))).toEqual([]);
    failed.length = 0;

    // The parts that load when first used (the looks, the check) come from the offline copy too.
    await tool(page, "Look");
    await see.visible(page.getByRole("heading", { level: 1, name: "Choose a look" }));
    await see.visible(page.getByRole("radio", { name: /Quiet/ }));
    await page.getByRole("button", { name: "Done" }).click();
    await tool(page, "Save as PDF");
    await see.visible(page.getByRole("heading", { level: 2, name: "Good to go" }));

    // The looks screen draws every template in its own typeface. Those extra typefaces are fetched the first
    // time a template is drawn (app/src/offline/precache.js keeps them out of the install: over a hundred files),
    // so a screen first opened offline falls back to a plain face. That is the only thing allowed to be missing.
    expect(failed.filter((p) => p !== "/sw.js" && !p.startsWith("/api/") && !/^\/assets\/.+\.woff2$/.test(p))).toEqual([]);
    expect(v.problems.filter((p) => !/Failed to load resource|ERR_INTERNET_DISCONNECTED/.test(p))).toEqual([]);
    await v.context.setOffline(false);
    await v.close();
  });
});
