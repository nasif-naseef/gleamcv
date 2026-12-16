// One browser, one page, many resumes: the way every template tool draws.
// It starts Vite's development server on a free local port, opens harness.html
// in the browser the engine would use (SHORTLIST_CHROME, Playwright's, Chrome),
// and gives back draw() and pdf(). close() stops both; call it in a finally.
import { createServer } from "vite";
import { fileURLToPath } from "node:url";
import { launchBrowser } from "../../../../engine/lib/browser.js";

const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));

export async function openHarness() {
  const server = await createServer({
    configFile: `${ROOT}vite.config.js`,
    logLevel: "error",
    server: { host: "127.0.0.1", port: 0, strictPort: false, hmr: false },
  });
  await server.listen();
  const address = server.httpServer.address();
  const base = `http://127.0.0.1:${address.port}`;
  let browser;
  try {
    browser = await launchBrowser();
    const context = await browser.newContext({ viewport: { width: 1000, height: 1300 } });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await page.goto(`${base}/src/looks/tools/harness.html`);
    await page.waitForFunction(() => window.__ready, null, { timeout: 120000 });
    const api = {
      page,
      errors,
      // Draws a resume; resolves with the preview's page count.
      draw: (resume, { paper = "a4", letter = false } = {}) => page.evaluate((args) => window.__draw(args), { resume, paper, letter }),
      // Adds an unlisted template from a record, so a part can be tried alone.
      // Asks the page for something from window.__tools (looks, select, parts, person, caseResume ...).
      tool: (name, ...args) => page.evaluate(([n, a]) => window.__tools[n](...a), [name, args]),
      define: (spec) => page.evaluate((s) => window.__define(s), spec),
      // The drawn resume as the browser prints it.
      async pdf() {
        await page.emulateMedia({ media: "print" });
        try {
          return await page.pdf({ preferCSSPageSize: true, printBackground: true });
        } finally {
          await page.emulateMedia({ media: "screen" });
        }
      },
      async close() {
        await browser?.close();
        await server.close();
      },
    };
    return api;
  } catch (error) {
    await browser?.close();
    await server.close();
    throw error;
  }
}
