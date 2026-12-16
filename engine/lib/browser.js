// Finds a Chromium-based browser to print with. In order:
//   1. GLEAMCV_CHROME: a path to a Chrome/Chromium/Edge executable
//   2. the browser Playwright downloads (`npx playwright install chromium`)
//   3. an installed Google Chrome, then Microsoft Edge
// No browser is bundled, so installing the package stays small.

import { setting } from "./env.js";

export class NoBrowserError extends Error {}

// `extra` is passed to Playwright's launch (the browser tests add Chrome flags).
export async function launchBrowser(extra = {}) {
  const { chromium } = await import("playwright-core"); // loaded when a browser is needed
  const tried = [];
  const attempts = [];
  const chrome = setting("CHROME");
  if (chrome) attempts.push(["GLEAMCV_CHROME", { executablePath: chrome }]);
  attempts.push(["Playwright's Chromium", {}], ["Google Chrome", { channel: "chrome" }], ["Microsoft Edge", { channel: "msedge" }]);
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
      "  - install Google Chrome or Microsoft Edge",
      "  - run: npx playwright install chromium",
      "  - set GLEAMCV_CHROME to the path of a Chrome or Chromium executable",
      "Tried:",
      ...tried.map((t) => `  ${t}`),
    ].join("\n")
  );
}
