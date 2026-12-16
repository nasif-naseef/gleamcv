// The text of a GitHub release: the short summary at the top of the version's
// section in CHANGELOG.md, then a link to the full list of changes.
//   node scripts/release-notes.js 0.1.2
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const REPO = "https://github.com/nasif-naseef/shortlist-resume";

// The summary is whatever stands between "## 0.1.2 (date)" and its first "###".
export function releaseNotes(changelog, version) {
  const lines = changelog.split(/\r?\n/);
  const start = lines.findIndex((line) => line === `## ${version}` || line.startsWith(`## ${version} `));
  if (start < 0) throw new Error(`CHANGELOG.md has no "## ${version}" section. Rename "Unreleased" to it first.`);
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => /^#{2,3} /.test(line));
  const summary = rest.slice(0, end < 0 ? undefined : end).join("\n").trim();
  if (!summary) {
    throw new Error(`The ${version} section of CHANGELOG.md has no summary. Write a few plain sentences under its heading, before the first "###".`);
  }
  return `${summary}\n\n[Everything that changed](${REPO}/blob/shortlist-resume-v${version}/CHANGELOG.md)\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    process.stdout.write(releaseNotes(readFileSync(new URL("../CHANGELOG.md", import.meta.url), "utf8"), process.argv[2]));
  } catch (error) {
    console.error(`::error::${error.message}`);
    process.exit(1);
  }
}
