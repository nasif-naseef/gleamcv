// Finds a Chromium-based browser to print with. In order:
//   1. GLEAMCV_CHROME: a path to a Chrome/Chromium/Edge executable
//   2. an installed Google Chrome, then Microsoft Edge
//   3. the browser Playwright downloads (`npx playwright install chromium`), last
//      because it prints some fonts as Type 3 glyphs without space characters, which
//      applicant systems read as words run together; Chrome's own build does not.
// No browser is bundled, so installing the package stays small.

import { setting } from "./env.js";

export class NoBrowserError extends Error {}

// `extra` is passed to Playwright's launch (the browser tests add Chrome flags).
export async function launchBrowser(extra = {}) {
  const { chromium } = await import("playwright-core"); // loaded when a browser is needed
  const tried = [];
  const attempts = [];
  const chrome = setting("CHROME");
  if (chrome) attempts.push([process.env.GLEAMCV_CHROME ? "GLEAMCV_CHROME" : "SHORTLIST_CHROME", { executablePath: chrome }]);
  attempts.push(["Google Chrome", { channel: "chrome" }], ["Microsoft Edge", { channel: "msedge" }], ["Playwright's Chromium", {}]);
  for (const [label, options] of attempts) {
    try {
      const browser = await chromium.launch({ headless: true, ...options, ...extra });
      browser.source = label; // which of the attempts worked, for `doctor`
      return browser;
    } catch (error) {
      tried.push(`${label}: ${error.message.split("\n")[0]}`);
    }
  }
  throw new NoBrowserError(
    [
      "No Chromium-based browser found to print with. Fix it with one of:",
      "  - install Google Chrome or Microsoft Edge (best: it prints every font as real text)",
      "  - run: npx playwright install chromium (it prints some fonts as shapes without spaces)",
      "  - set GLEAMCV_CHROME to the path of a Chrome or Chromium executable",
      "Tried:",
      ...tried.map((t) => `  ${t}`),
    ].join("\n")
  );
}
