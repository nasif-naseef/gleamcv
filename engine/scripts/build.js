// Prepares engine/dist from the web app, so the published package is self-contained:
//   dist/model.js  the app's resume model (normaliser, backup format, modes), bundled for Node
//   dist/app/      the built web app, which `render` and `pages` print through
// Run from the repo root after `npm run build` (the root script build:engine does both).
import { build } from "vite";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const dist = here("../dist");
const appBuild = here("../../build");

if (!existsSync(`${appBuild}/index.html`)) {
  console.error("No web app build found. Run `npm run build` at the repo root first.");
  process.exit(1);
}

rmSync(dist, { recursive: true, force: true });

await build({
  configFile: false,
  logLevel: "warn",
  build: {
    outDir: dist,
    emptyOutDir: false,
    minify: false,
    lib: { entry: here("./model-entry.js"), formats: ["es"], fileName: () => "model.js" },
  },
});

// Only the editor: start from index.html and follow every asset it, its
// scripts and its stylesheets name. The landing page (welcome/) and its images
// and runtime kit are left out, which keeps the package small.
const keep = new Set(["index.html", "early.js", "favicon.ico", "favicon.svg", "manifest.json", "licenses.txt"]);
const queue = ["index.html"];
while (queue.length) {
  const text = readFileSync(join(appBuild, queue.pop()), "utf8");
  const pattern = /(?<![\w-])([\w-]+-[\w-]{8}\.(?:js|css|woff2?|ttf|webp|png|jpe?g|svg))/g;
  for (const [, name] of Array.from(text.matchAll(pattern))) {
    const file = `assets/${name}`;
    if (!keep.has(file) && existsSync(join(appBuild, file))) {
      keep.add(file);
      if (/\.(js|css)$/.test(name)) queue.push(file);
    }
  }
}
mkdirSync(`${dist}/app/assets`, { recursive: true });
for (const file of keep) cpSync(join(appBuild, file), join(dist, "app", file));
// The package carries the project licence and the fonts' licence texts (dist/app/licenses.txt).
cpSync(here("../../LICENSE"), here("../LICENSE"));
console.log(`engine/dist ready: model.js and app/ (${keep.size} files)`);
