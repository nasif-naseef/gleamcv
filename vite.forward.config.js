import { defineConfig } from "vite";
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { killSwitchSource } from "./app/src/offline/precache.js";
import { LANDING_PATH } from "./app/src/site.js";

// The build GitHub Pages serves (.github/workflows/deploy-site.yml): only
// forwarding pages. GleamCV's home is the Cloudflare address (app/src/site.js);
// these pages send people there and carry saved resumes along (app/src/move.js).
// `npm run build:forward` writes build-forward/.
const here = (path) => fileURLToPath(new URL(path, import.meta.url));

// Pages needs a .nojekyll file, and the icons and manifest of the old address
// keep answering for the browsers that installed it. sw.js is the kill switch:
// a browser that holds the old offline copy of the editor here swaps it for
// these pages, empties the old cache and unregisters the worker.
const pagesFiles = () => ({
  name: "pages-files",
  apply: "build",
  closeBundle() {
    const out = here("build-forward");
    writeFileSync(`${out}/.nojekyll`, "");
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
  base: LANDING_PATH,
  publicDir: false,
  plugins: [pagesFiles()],
  build: {
    outDir: here("build-forward"),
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
