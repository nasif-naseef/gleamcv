// Lays out the old GitHub Pages address as a user site, for after the
// repository is renamed (docs/old-pages-address/README.md):
//
//   node scripts/old-pages-site.js <out-dir>     (after npm run build:forward)
//
// writes, for the repository nasif-naseef.github.io:
//   shortlist-resume/   the forwarding pages (build-forward/), served at
//                       https://nasif-naseef.github.io/shortlist-resume/
//   404.html            the forwarder's 404 page: GitHub Pages answers every
//                       unknown address of a site with the root 404.html, so an
//                       old link such as /shortlist-resume/welcome/privacy.html
//                       still reaches the forwarder
//   index.html          a plain page for the site's own root
//   .nojekyll
// Nothing here creates or pushes anything; the deploy workflow does the push.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));

export function layOut(out, from = join(root, "build-forward")) {
  if (!existsSync(join(from, "index.html"))) throw new Error(`${from} has no forwarding pages: run npm run build:forward first.`);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(join(out, "shortlist-resume"), { recursive: true });
  cpSync(from, join(out, "shortlist-resume"), { recursive: true });
  cpSync(join(from, "404.html"), join(out, "404.html"));
  writeFileSync(join(out, ".nojekyll"), "");
  writeFileSync(
    join(out, "index.html"),
    `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>GleamCV</title>
<meta name="robots" content="noindex">
</head>
<body>
<main>
  <p>The free resume builder GleamCV is at <a href="https://gleamcv.pages.dev/">gleamcv.pages.dev</a>. It was called Shortlist before.</p>
</main>
</body>
</html>
`
  );
  return out;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const out = process.argv[2];
  if (!out) {
    console.error("Usage: node scripts/old-pages-site.js <out-dir>");
    process.exit(2);
  }
  console.log(`Wrote ${layOut(resolve(out))}`);
}
