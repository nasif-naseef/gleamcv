// With reduced motion the background is one still picture; without, it keeps moving.
// The background is drawn with WebGL, so the test counts draw calls: a still picture is drawn once
// and not again, however many frames pass.
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { start, visitor } from "./harness.js";
import { see } from "./see.js";

let env;
beforeAll(async () => (env = await start()));
afterAll(() => env?.stop());

const count = (context) =>
  context.addInitScript(() => {
    window.__draws = 0;
    for (const gl of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
      const draw = gl.prototype.drawArrays;
      gl.prototype.drawArrays = function (...args) {
        window.__draws++;
        return draw.apply(this, args);
      };
    }
  });
// Lets this many frames pass (frames, not a pause: a slow machine waits longer, not less).
const frames = (page, n) =>
  page.evaluate(
    (n) =>
      new Promise((done) => {
        let seen = 0;
        const tick = () => (++seen >= n ? done() : requestAnimationFrame(tick));
        requestAnimationFrame(tick);
      }),
    n
  );
const draws = (page) => page.evaluate(() => window.__draws);

describe.each(["desktop", "phone"])("the background, %s", (size) => {
  describe.each([
    ["the editor", "/?start"],
    ["the landing page", "/welcome/"],
  ])("%s", (_, path) => {
    const open = async (reducedMotion) => {
      const v = await visitor(env, { size, reducedMotion });
      await count(v.context);
      const page = await v.open(path);
      // The picture is drawn once the page is usable: wait for its first frame.
      await expect.poll(() => draws(page), { timeout: 15_000 }).toBeGreaterThan(0);
      return { v, page };
    };

    test("reduced motion: one still picture", async () => {
      const { v, page } = await open("reduce");
      await frames(page, 5);
      const first = await draws(page);
      await frames(page, 40);
      expect(await draws(page)).toBe(first);
      expect(first).toBeLessThanOrEqual(2);
      // The page itself is not still: it can be used, and a key press does not start the picture again.
      await page.keyboard.press("Tab");
      await frames(page, 20);
      expect(await draws(page)).toBe(first);
      if (path.startsWith("/?")) await see.visible(page.getByRole("button", { name: /My next job/ }));
      expect(v.problems).toEqual([]);
      await v.close();
    });

    test("without that setting the picture keeps moving (so the test above can fail)", async () => {
      const { v, page } = await open("no-preference");
      const first = await draws(page);
      await expect.poll(async () => { await frames(page, 10); return (await draws(page)) - first; }, { timeout: 15_000 }).toBeGreaterThan(5);
      expect(v.problems).toEqual([]);
      await v.close();
    });
  });
});
