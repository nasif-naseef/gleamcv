// The print check: each template is printed to PDF on A4 and US Letter with
// four people's resumes and eleven hard cases, and the PDF is read back.
//
//   npm run looks:print                          every template, both papers, everything
//   npm run looks:print -- --ids quiet,band      some templates
//   npm run looks:print -- --tier safe --paper a4 --quick     a tier on A4, the four people only
//   options: --people student,pm   --cases arabic,long-name   --json report.json
//
// What it looks for, on every page: words overlapping, words outside the
// margins, a heading alone at the foot of a page, a blank page, text missing or
// out of order or with no spaces between words, and a page count that differs
// from the editor preview's. Exit code 1 when anything is found.
import { writeFile } from "node:fs/promises";
import { openHarness } from "./server.mjs";
import { parseArgs } from "./args.mjs";
import { pageCount, rawText, words } from "./pdf.mjs";
import { checkPrint } from "./checks.mjs";

export async function printCheck(argv = process.argv.slice(2), harness) {
  const args = parseArgs(argv);
  const papers = args.paper === "a4" || args.paper === "letter" ? [args.paper] : ["a4", "letter"];
  const own = !harness;
  harness ??= await openHarness();
  const report = [];
  try {
    const looks = args.part ? (await Promise.all([].concat(args.part).map((p) => harness.tool("parts", p)))).flat() : await harness.tool("select", args);
    const people = args.people ? String(args.people).split(",") : await harness.tool("people");
    const cases = args.quick ? [] : args.cases ? String(args.cases).split(",") : await harness.tool("cases");
    const scenarios = [...people.map((id) => ({ id, resume: () => harness.tool("person", id) })), ...cases.map((id) => ({ id, resume: () => harness.tool("caseResume", id, "pm") }))];
    const queue = new Set();
    const t0 = Date.now();
    let runs = 0;
    for (const spec of looks) {
      const look = args.part ? await harness.define(spec) : spec;
      let found = 0;
      for (const paper of papers) {
        for (const sc of scenarios) {
          const resume = await sc.resume();
          resume.theme = { ...resume.theme, template: look.id, primary: look.colours[0][0], secondary: look.colours[0][1], fontFamily: look.pairs[0][1] };
          const { pages: previewPages } = await harness.draw(resume, { paper });
          const leaves = await harness.page.evaluate(() => window.__leaves());
          const pdf = await harness.pdf();
          const job = (async () => {
            const [pages, raw, count] = await Promise.all([words(pdf), rawText(pdf), pageCount(pdf)]);
            const problems = checkPrint({ pages, raw, leaves, previewPages: previewPages === count ? count : previewPages, rtl: resume.theme.language === "ar" || resume.theme.language === "he" || resume.theme.language === "fa" });
            if (pages.length !== count) problems.push({ kind: "page count", detail: "poppler's two page counts differ" });
            for (const p of problems) report.push({ id: look.id, paper, scenario: sc.id, pages: count, ...p });
            found += problems.length;
          })().finally(() => queue.delete(job));
          queue.add(job);
          runs++;
          if (queue.size >= 4) await Promise.race(queue);
        }
      }
      await Promise.all(queue);
      console.log(`${look.id.padEnd(22)} ${papers.join("+")}  ${scenarios.length * papers.length} prints  ${found ? `${found} problem(s)` : "clean"}`);
    }
    await Promise.all(queue);
    const secs = ((Date.now() - t0) / 1000).toFixed(0);
    if (harness.errors.length) console.log(`The page reported ${harness.errors.length} error(s), first: ${harness.errors[0]}`);
    if (report.length) {
      const byKind = {};
      for (const r of report) byKind[r.kind] = (byKind[r.kind] ?? 0) + 1;
      console.log(`\n${report.length} problem(s) in ${runs} prints (${secs}s): ${Object.entries(byKind).map(([k, n]) => `${k} ${n}`).join(", ")}`);
      for (const r of report.slice(0, args.all ? undefined : 40)) console.log(`  ${r.id} ${r.paper} ${r.scenario} (${r.pages}p) ${r.kind}: ${r.detail}`);
      if (report.length > 40 && !args.all) console.log(`  ... ${report.length - 40} more (--all lists them, --json writes them)`);
    } else console.log(`\nAll clean: ${runs} prints in ${secs}s.`);
    if (args.json) await writeFile(String(args.json), JSON.stringify(report, null, 2));
    return report;
  } finally {
    if (own) await harness.close();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  printCheck()
    .then((report) => process.exit(report.length ? 1 : 0))
    .catch((e) => {
      console.error(e.stack ?? e.message);
      process.exit(2);
    });
}
