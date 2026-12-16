#!/usr/bin/env node
// Writes plugin/evals/mocks/shortlist/: stand-ins for the Shortlist MCP tools
// in `claude plugin eval` runs, whose sandbox can't start the real server
// (no network for npx). The format guide and the example are the engine's
// real output; checks answer as if they passed, because the graders read the
// files the agent writes, not these answers.
// `node scripts/eval-mocks.js --check` exits 1 if the files are out of date.
// Needs the engine's dist/ (npm run build:engine).
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const dir = join(root, "plugin", "evals", "mocks", "shortlist");
const { formatGuide } = await import(join(root, "engine", "lib", "format.js"));
const { exampleText } = await import(join(root, "engine", "lib", "examples.js"));

const json = (data) => JSON.stringify(data, null, 2);
const mocks = {
  "resume_format.md": formatGuide(),
  "example_resume.md": await exampleText("professional"),
  "validate_resume.md": json({ ok: true, changes: [] }),
  "count_pages.md": json({ pages: 1 }),
  "fit_to_pages.md": json({
    target: 1,
    before: 2,
    pages: 1,
    fits: true,
    steps: [
      { option: "spacing", to: "compact", pages: 2 },
      { option: "margins", to: "narrow", pages: 1 },
    ],
    theme: { spacing: "compact", margins: "narrow" },
  }),
  "check_resume.md": json({ pages: 1, faults: [], hints: [], fine: ["Your name and a way to contact you are there", "It fits one page"] }),
  "match_job_ad.md": json({ terms: [{ term: "Kafka", count: 3, kind: "name", found: true }, { term: "Airflow", count: 1, kind: "name", found: false }], found: 1, total: 2 }),
  "compare_resumes.md": json({ ok: true, coverage: 1, missing: [], newNumbers: [], newNames: [] }),
  "ats_check.md": json({ ok: true, summary: { fail: 0, warn: 0, pass: 9 }, checks: [] }),
};
const file = (body) => `---\ntype: fixed\n---\n\n${body.trimEnd()}\n`;

if (process.argv.includes("--check")) {
  const stale = Object.entries(mocks).filter(([name, body]) => {
    const path = join(dir, name);
    return !existsSync(path) || readFileSync(path, "utf8") !== file(body);
  });
  if (stale.length) {
    console.error(`Eval mocks are out of date (${stale.map(([n]) => n).join(", ")}). Run: npm run sync:mocks`);
    process.exit(1);
  }
  console.log("Eval mocks match the engine.");
} else {
  mkdirSync(dir, { recursive: true });
  for (const [name, body] of Object.entries(mocks)) writeFileSync(join(dir, name), file(body));
  console.log(`Wrote ${Object.keys(mocks).length} mocks to plugin/evals/mocks/shortlist/.`);
}
