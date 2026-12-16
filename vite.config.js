import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { killSwitchSource, precacheManifest, workerSource } from "./app/src/offline/precache.js";
import { fileURLToPath } from "node:url";
import { fontLicences } from "./scripts/font-licences.js";
import { brokenFontShorthand } from "./app/welcome/fontShorthand.js";

// The web app lives in app/; the rest of the repo is the Claude plugin.
const here = (path) => fileURLToPath(new URL(path, import.meta.url));

// The offline service worker: build/sw.js, with every file of this build in a
// versioned precache.
// GLEAMCV_SW=off writes the kill-switch worker instead (see the plan in
// docs/plans/2026-12-07-competitor-scan.md).
const serviceWorker = () => ({
  name: "service-worker",
  apply: "build",
  closeBundle() {
    const out = here("build");
    if (process.env.GLEAMCV_SW === "off") {
      writeFileSync(`${out}/sw.js`, killSwitchSource());
      return;
    }
    const files = readdirSync(out, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => {
        const full = `${entry.parentPath}/${entry.name}`;
        return { path: full.slice(out.length + 1).split("\\").join("/"), content: readFileSync(full) };
      });
    writeFileSync(`${out}/sw.js`, workerSource(precacheManifest(files)));
  },
});

// Fails the build when a landing page comes out with a font shorthand browsers drop
// (see app/welcome/fontShorthand.js).
const landingFonts = () => ({
  name: "landing-fonts",
  apply: "build",
  closeBundle() {
    const dir = `${here("build")}/welcome`;
    const broken = readdirSync(dir).filter((name) => name.endsWith(".html") && brokenFontShorthand(readFileSync(`${dir}/${name}`, "utf8")));
    if (broken.length) {
      throw new Error(`welcome/${broken.join(", welcome/")}: the build wrote a font: shorthand that starts with a percentage, which browsers drop. Use font-family and font-size instead.`);
    }
  },
});

// The site's security policy lives in app/public/_headers (Cloudflare). GitHub Pages
// can't send headers, so the build also writes it into each page as a meta tag, minus
// frame-ancestors, which a meta tag ignores.
// build/licenses.txt: the fonts' licence texts, which the engine's package carries too.
const fontLicenceFile = () => ({
  name: "font-licences",
  apply: "build",
  closeBundle() {
    writeFileSync(`${here("build")}/licenses.txt`, fontLicences(here(".")));
  },
});

const policyMeta = () => ({
  name: "policy-meta",
  apply: "build",
  transformIndexHtml() {
    const headers = readFileSync(here("app/public/_headers"), "utf8");
    const policy = headers.match(/Content-Security-Policy: (.+)/)[1].replace(/;?\s*frame-ancestors[^;]*/, "");
    return [{ tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: policy }, injectTo: "head-prepend" }];
  },
});

export default defineConfig({
  root: here("app"),
  plugins: [react(), policyMeta(), landingFonts(), fontLicenceFile(), serviceWorker()],
  // Relative asset paths so the build works under the GitHub Pages sub-path.
  base: "./",
  build: {
    outDir: here("build"),
    emptyOutDir: true,
    // Pages: the app (index.html), the landing page (welcome/index.html) and its privacy page.
    rollupOptions: {
      input: { app: here("app/index.html"), welcome: here("app/welcome/index.html"), privacy: here("app/welcome/privacy.html") },
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: here("app/src/setupTests.js"),
    // Tests are found under app/ only; designs/ has its own configs and test runs.
    exclude: ["**/node_modules/**"],
    // jsdom has no IntersectionObserver, so the look tests draw all 108 templates: 2 s alone, over 5 s on a busy machine.
    testTimeout: 15_000,
  },
});
