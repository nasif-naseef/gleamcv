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

// The editor holds a whole resume, so a script that got in could send it to any host a rule lets
// it reach. A live session's socket goes to the page's own host, which 'self' covers in Chrome
// and Firefox (checked with a real socket in both); the own host is also named for browsers that
// read 'self' as http and https only. No open `wss:`.
test("the connection rule names no open socket scheme", () => {
  const policy = readFileSync(resolve(app, "public/_headers"), "utf8").match(/Content-Security-Policy: (.+)/)[1];
  const connect = policy.split(";").map((d) => d.trim()).find((d) => d.startsWith("connect-src ")).split(/\s+/).slice(1);
  expect(connect).toEqual(["'self'", "data:", "blob:", "wss://gleamcv.pages.dev"]);
});
