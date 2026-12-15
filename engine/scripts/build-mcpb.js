// Builds engine/shortlist-resume.mcpb, the one-click bundle for Claude Desktop.
// Stages exactly what npm would publish (npm pack), adds manifest.json and the
// icon, installs the production dependencies, then packs with the official CLI.
// Run from the repo root after `npm run build:engine` (the root script build:mcpb does both).
import { cpSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const engine = fileURLToPath(new URL("..", import.meta.url));
const out = join(engine, "shortlist-resume.mcpb");
const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const npx = process.platform === "win32" ? "npx.cmd" : "npx";
const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, stdio: ["ignore", "pipe", "inherit"], encoding: "utf8" });

if (!existsSync(join(engine, "dist/app/index.html"))) {
  console.error("No engine build found. Run `npm run build:engine` at the repo root first.");
  process.exit(1);
}

const work = mkdtempSync(join(tmpdir(), "shortlist-mcpb-"));
try {
  const tarball = JSON.parse(run(npm, ["pack", "--json", "--ignore-scripts", "--pack-destination", work], engine))[0].filename;
  run("tar", ["-xzf", tarball], work);
  const stage = join(work, "package");
  for (const file of ["manifest.json", "icon.png"]) cpSync(join(engine, file), join(stage, file));
  run(npm, ["install", "--omit=dev", "--ignore-scripts", "--no-audit", "--no-fund"], stage);
  rmSync(out, { force: true });
  execFileSync(npx, ["-y", "@anthropic-ai/mcpb", "pack", stage, out], { stdio: "inherit" });
  console.log(`Wrote ${out}`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
