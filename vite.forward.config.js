import { defineConfig } from "vite";
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { killSwitchSource } from "./app/src/offline/precache.js";
import { OLD_HOMES } from "./app/src/site.js";

// The builds of the two old addresses (app/src/site.js: OLD_HOMES): only
// forwarding pages. GleamCV's home is the Cloudflare Pages address; these pages
// send people there and carry saved resumes along (app/src/move.js).
//   npm run build:forward           GitHub Pages (.github/workflows/deploy-site.yml),
//                                   served from /shortlist-resume/: build-forward/
//   npm run build:forward:worker    the Worker's own address, served from /
//                                   (hosted/wrangler.jsonc): build-forward-worker/
const target = process.env.GLEAMCV_FORWARD === "worker" ? "worker" : "github";
const home = OLD_HOMES[target === "worker" ? 1 : 0];
const outName = target === "worker" ? "build-forward-worker" : "build-forward";
const here = (path) => fileURLToPath(new URL(path, import.meta.url));

// Pages needs a .nojekyll file, and the icons and manifest of the old address
// keep answering for the browsers that installed it. sw.js is the kill switch:
// a browser that holds the old offline copy of the editor here swaps it for
// these pages, empties the old cache and unregisters the worker.
const pagesFiles = () => ({
  name: "pages-files",
  apply: "build",
  closeBundle() {
    const out = here(outName);
    if (target === "github") writeFileSync(`${out}/.nojekyll`, "");
    // Cloudflare reads _headers from the folder it serves. The pages hold no inline
    // script and set their own policy in a meta tag; these add the rest, and make
    // the kill switch always fetched fresh so it takes effect on the next visit.
    if (target === "worker") copyFileSync(here("app/forward/_headers"), `${out}/_headers`);
    writeFileSync(`${out}/sw.js`, killSwitchSource());
    writeFileSync(`${out}/robots.txt`, "User-agent: *\nDisallow:\n");
    for (const file of ["favicon.svg", "favicon.ico", "apple-touch-icon.png", "logo192.png", "logo512.png", "maskable-512.png", "manifest.json"]) {
      copyFileSync(here(`app/public/${file}`), `${out}/${file}`);
    }
    // Links shared before the move name this picture.
    mkdirSync(`${out}/welcome`, { recursive: true });
    copyFileSync(here("app/public/welcome/share.jpg"), `${out}/welcome/share.jpg`);
  },
});

export default defineConfig({
  root: here("app/forward"),
  base: home.path,
  publicDir: false,
  plugins: [pagesFiles()],
  build: {
    outDir: here(outName),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: here("app/forward/index.html"),
        welcome: here("app/forward/welcome/index.html"),
        privacy: here("app/forward/welcome/privacy.html"),
        notfound: here("app/forward/404.html"),
      },
    },
  },
});
