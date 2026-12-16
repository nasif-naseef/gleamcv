// The site's security policy (app/public/_headers) is script-src 'self': a
// browser refuses a script written inside a page, without any visible error.
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "vitest";

const app = resolve(__dirname, "..");
const pages = ["", "welcome", "public"].flatMap((dir) =>
  readdirSync(resolve(app, dir)).filter((f) => f.endsWith(".html")).map((f) => resolve(app, dir, f))
);

test("no page carries an inline script or handler", () => {
  expect(pages.length).toBeGreaterThan(2);
  for (const page of pages) {
    const html = readFileSync(page, "utf8").replace(/<!--[\s\S]*?-->/g, "");
    const inline = [...html.matchAll(/<script\b([^>]*)>/g)].filter(([, attrs]) => !/\bsrc=/.test(attrs) && !/application\/ld\+json/.test(attrs));
    expect(inline.map((m) => m[0]), page).toEqual([]);
    expect(html, page).not.toMatch(/\son[a-z]+=["']/i);
  }
});
