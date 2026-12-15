// Temporary: prints the professional example in every template's own look.
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const { TEMPLATE_IDS } = await import("../../engine/dist/model.js");
const base = JSON.parse(readFileSync("engine/examples/professional.json", "utf8"));
const r = base.resume ?? base;
const report = [];
for (const id of TEMPLATE_IDS) {
  const file = `out/${id}.json`;
  writeFileSync(file, JSON.stringify({ ...r, theme: { template: id, language: r.theme?.language ?? "en" } }));
  const res = JSON.parse(execFileSync("node", ["engine/cli.js", "render", file, "--out", `out/${id}.pdf`, "--json"]).toString());
  const v = JSON.parse(execFileSync("node", ["engine/cli.js", "validate", file, "--json"]).toString());
  report.push({ id, pages: res.pages, match: res.match });
  console.log(id, res.pages, res.match);
}
writeFileSync("out/report.json", JSON.stringify(report, null, 2));
