import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { cpSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { killSwitchSource, precacheManifest, workerSource } from "./app/src/offline/precache.js";
import { fileURLToPath } from "node:url";

// The web app lives in app/; the rest of the repo is the Claude plugin.
const here = (path) => fileURLToPath(new URL(path, import.meta.url));

// The landing page's kit loads these at run time with
// import(new URL(..., import.meta.url)). Vite bundles the kit's entry script
// into build/assets/, so the folders it reaches for must sit beside it there.
const LANDING_RUNTIME = ["effects", "ui", "moments"];
const copyLandingRuntime = () => ({
  name: "copy-landing-runtime",
  apply: "build",
  closeBundle() {
    for (const dir of LANDING_RUNTIME) {
      cpSync(here(`app/welcome/assets/${dir}`), here(`build/assets/${dir}`), { recursive: true });
    }
  },
});

// The offline service worker: build/sw.js, with every file of this build in a
// versioned precache. Runs after copyLandingRuntime, so the kit is included.
// SHORTLIST_SW=off writes the kill-switch worker instead (see the plan in
// docs/plans/2026-12-07-competitor-scan.md).
const serviceWorker = () => ({
  name: "service-worker",
  apply: "build",
  closeBundle() {
    const out = here("build");
    if (process.env.SHORTLIST_SW === "off") {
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

export default defineConfig({
  root: here("app"),
  plugins: [react(), copyLandingRuntime(), serviceWorker()],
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
  },
});
