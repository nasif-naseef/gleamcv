// Shared helpers for the browser tests: one Chrome for the run, a fresh private window per test,
// every request outside the local server recorded, and the console watched for errors.
import { launchBrowser } from "../engine/lib/browser.js";
import { HOST, serveBuild } from "./site.js";

export const SIZES = { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } };

export async function start() {
  const server = await serveBuild();
  const browser = await launchBrowser({ args: [`--host-resolver-rules=MAP ${HOST} 127.0.0.1:${server.port}, MAP * ~NOTFOUND , EXCLUDE 127.0.0.1`, "--ignore-certificate-errors"] });
  return { server, browser, stop: async () => { await browser.close(); await server.close(); } };
}

// A new private window. `problems` collects what must fail the test: a request to any other host,
// a script error, an error in the console, a page that blocks itself by policy.
export async function visitor(env, { size = "desktop", reducedMotion = "no-preference", colorScheme = "dark", storage, offline = false, ...rest } = {}) {
  const context = await env.browser.newContext({ viewport: SIZES[size], reducedMotion, colorScheme, ignoreHTTPSErrors: true, acceptDownloads: true, serviceWorkers: "allow", ...rest });
  context.setDefaultTimeout(15_000);
  const problems = [];
  const watch = (page) => {
    page.on("pageerror", (e) => problems.push(`script error: ${e.message} (${page.url()})`));
    page.on("console", (m) => {
      if (m.type() !== "error") return;
      const text = m.text();
      // The browser reports a refused request as a console error too; the request itself is checked below.
      if (offline && /ERR_INTERNET_DISCONNECTED|ERR_FAILED|Failed to load resource/.test(text)) return;
      problems.push(`console: ${text}`);
    });
    page.on("request", (r) => {
      const url = new URL(r.url());
      if (url.protocol === "data:" || url.protocol === "blob:" || url.protocol === "about:") return;
      if (url.host !== HOST) problems.push(`outside request: ${r.url()}`);
    });
  };
  context.on("page", watch);
  return {
    context,
    problems,
    watch,
    open: async (path = "/") => {
      const page = await context.newPage();
      await page.goto(env.server.origin + path);
      return page;
    },
    close: () => context.close(),
  };
}
