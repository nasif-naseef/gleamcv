#!/usr/bin/env node
// One command sets the version everywhere, and one command finds a mismatch.
//   node scripts/version.js 0.3.0        sets every place below
//   node scripts/version.js --check      exits 1 if any place differs from engine/package.json
// The sites are plain-text patterns, so each file keeps its own formatting.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const SEMVER = "\\d+\\.\\d+\\.\\d+(?:-[0-9A-Za-z.-]+)?";
const TOP = `^(  "version": ")(${SEMVER})(")`;
const NESTED = (name) => `("name": "${name}",\\n\\s+"version": ")(${SEMVER})(")`;

// Each site: the file, a pattern whose second group is the version, and how many
// times it must match (a lockfile or manifest that loses its place is a failure, not a pass).
export const SITES = [
  { file: "engine/package.json", pattern: TOP, count: 1 },
  { file: "package.json", pattern: TOP, count: 1 },
  { file: "package-lock.json", pattern: `${TOP}|${NESTED("gleamcv-app")}|${NESTED("gleamcv")}`, count: 3 },
  { file: "hosted/package.json", pattern: TOP, count: 1 },
  { file: "engine/manifest.json", pattern: TOP, count: 1 },
  { file: "engine/server.json", pattern: `("version": ")(${SEMVER})(")`, count: 2 },
  { file: "plugin/.claude-plugin/plugin.json", pattern: TOP, count: 1 },
  { file: "plugin/.codex-plugin/plugin.json", pattern: TOP, count: 1 },
  { file: "plugin/.mcp.json", pattern: `("gleamcv@)(${SEMVER})(")`, count: 1 },
  { file: "plugin/mcp.codex.json", pattern: `("gleamcv@)(${SEMVER})(")`, count: 1 },
  { file: "gemini-extension.json", pattern: `("version": ")(${SEMVER})(")|("gleamcv@)(${SEMVER})(")`, count: 2 },
];

const regexOf = (site) => new RegExp(site.pattern, "gm");
// Every alternative has the version as its second group; with alternatives the version is the
// first defined group that looks like one, so find it by position.
const versionOf = (match) => {
  for (let i = 2; i < match.length; i += 3) if (match[i] !== undefined) return match[i];
  return undefined;
};

export function versionsFound(read) {
  return SITES.map((site) => ({ file: site.file, count: site.count, found: [...read(site.file).matchAll(regexOf(site))].map(versionOf) }));
}

// The problems, as plain sentences; an empty list means every place agrees.
export function mismatches(read) {
  const found = versionsFound(read);
  const want = found[0].found[0];
  const problems = [];
  for (const { file, count, found: list } of found) {
    if (list.length !== count) problems.push(`${file}: expected ${count} version number(s), found ${list.length}. Update SITES in scripts/version.js if the file changed.`);
    for (const v of list) if (v !== want) problems.push(`${file}: ${v}, but engine/package.json is ${want}.`);
  }
  return problems;
}

export function setEverywhere(read, write, version) {
  if (!new RegExp(`^${SEMVER}$`).test(version)) throw new Error(`"${version}" is not a version like 0.3.0.`);
  for (const site of SITES) {
    const text = read(site.file);
    // The first version-shaped text inside each match is the version itself.
    const next = text.replace(regexOf(site), (found) => found.replace(new RegExp(SEMVER), version));
    write(site.file, next);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = new URL("../", import.meta.url);
  const read = (file) => readFileSync(new URL(file, root), "utf8");
  const write = (file, text) => writeFileSync(new URL(file, root), text);
  const arg = process.argv[2];
  try {
    if (arg === "--check") {
      const problems = mismatches(read);
      if (problems.length) {
        for (const p of problems) console.error(`::error::${p}`);
        console.error("Run: node scripts/version.js <version> (it sets every place).");
        process.exit(1);
      }
      console.log(`ok - every place says ${versionsFound(read)[0].found[0]}`);
    } else if (arg) {
      setEverywhere(read, write, arg.replace(/^v/, ""));
      const problems = mismatches(read);
      if (problems.length) throw new Error(problems.join("\n"));
      console.log(`Version set to ${arg.replace(/^v/, "")} in ${SITES.length} files. Review with git diff, then rename "Unreleased" in CHANGELOG.md.`);
    } else {
      console.error("Usage: node scripts/version.js <version> | --check");
      process.exit(2);
    }
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
