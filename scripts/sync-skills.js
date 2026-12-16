#!/usr/bin/env node
// Copies plugin/skills/ (the source) to skills/ at the repo root, for hosts that
// read skills from the repository root: Gemini CLI extensions and `npx skills`.
// `node scripts/sync-skills.js --check` exits 1 if the copy is out of date.
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const source = join(root, "plugin", "skills");
const target = join(root, "skills");
const NOTE = "<!-- Generated from plugin/skills by scripts/sync-skills.js. Edit the source, then run npm run sync:skills. -->";

function files(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

// Puts the note right after the frontmatter, so name and description stay first.
function withNote(text) {
  const end = text.startsWith("---\n") ? text.indexOf("\n---\n", 4) : -1;
  if (end === -1) return `${NOTE}\n\n${text}`;
  const cut = end + 5;
  return `${text.slice(0, cut)}\n${NOTE}\n${text.slice(cut)}`;
}

function build(dir) {
  cpSync(source, dir, { recursive: true });
  for (const file of files(dir)) {
    if (file.endsWith(".md")) writeFileSync(file, withNote(readFileSync(file, "utf8")));
  }
}

function snapshot(dir) {
  return new Map(files(dir).map((file) => [relative(dir, file), readFileSync(file, "utf8")]));
}

if (process.argv.includes("--check")) {
  const temp = mkdtempSync(join(tmpdir(), "gleamcv-skills-"));
  try {
    build(temp);
    const want = snapshot(temp);
    const have = snapshot(target);
    const stale = [...new Set([...want.keys(), ...have.keys()])].filter((key) => want.get(key) !== have.get(key));
    if (stale.length) {
      console.error(`skills/ is out of date with plugin/skills (${stale.join(", ")}). Run: npm run sync:skills`);
      process.exit(1);
    }
    console.log("skills/ matches plugin/skills.");
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
} else {
  rmSync(target, { recursive: true, force: true });
  build(target);
  console.log(`Wrote ${files(target).length} files to skills/.`);
}
