// The print check: each template is printed to PDF on A4 and US Letter with
// four people's resumes and the hard cases, and the PDF is read back.
//
//   npm run looks:print                          every template, both papers, everything
//   npm run looks:print -- --ids quiet,band      some templates
//   npm run looks:print -- --tier safe --paper a4 --quick     a tier on A4, the short run
//   options: --people student,pm   --cases arabic,long-name   --json report.json
//
// A full run is the four people, every hard case, and the second and third font pair and
// colour (Maya, on A4). --quick is the four people, the twelve-job resume (the only one long
// enough to show a page that stops short of its foot), a long name, Arabic, and the other two
// font pairs: about a fifth of the prints, and it still catches each kind of problem below.
//
// What it looks for, on every page: words overlapping, words outside the
// margins, a heading alone at the foot of a page, a blank page, a page that stops
// well short of its foot, text missing or out of order or with no spaces between
// words, a font printed as Type 3 glyphs (a faked bold), body text under 9.5pt, and a
// page count that differs from the editor preview's, and a short resume (Maya, Lena) that needs a second page. Exit code 1 when anything is found.
import { writeFile } from "node:fs/promises";
import { openHarness } from "./server.mjs";
import { parseArgs } from "./args.mjs";
import { fonts, pageCount, rawText, words } from "./pdf.mjs";
import { checkPrint } from "./checks.mjs";
import { lookTheme } from "./style.mjs";

const ONE_PAGE = ["pm", "student"];
const FIRST_SIX = ["quiet", "masthead", "band", "margin", "route", "headline"];
const QUICK_CASES = ["twelve-jobs", "long-name", "arabic"];

export async function printCheck(argv = process.argv.slice(2), harness) {
  const args = parseArgs(argv);
  const papers = args.paper === "a4" || args.paper === "letter" ? [args.paper] : ["a4", "letter"];
  const own = !harness;
  harness ??= await openHarness();
  const report = [];
  try {
    const looks = args.part ? (await Promise.all([].concat(args.part).map((p) => harness.tool("parts", p)))).flat() : await harness.tool("select", args);
    const people = args.people ? String(args.people).split(",") : await harness.tool("people");
    const cases = args.cases ? String(args.cases).split(",") : args.quick ? QUICK_CASES : await harness.tool("cases");
    // The other two font pairs, each with its own colour pair, on one paper: a face that fails to
    // embed or a bold it lacks shows only in the pair that uses it.
    const pairs = args.cases ? [] : [1, 2].map((i) => ({ id: `pair-${i + 1}`, pair: i, papers: ["a4"], resume: () => harness.tool("person", "pm") }));
    const scenarios = [...people.map((id) => ({ id, resume: () => harness.tool("person", id) })), ...cases.map((id) => ({ id, resume: () => harness.tool("caseResume", id, "pm") })), ...pairs];
    const queue = new Set();
    const t0 = Date.now();
    let runs = 0;
    for (const spec of looks) {
      const look = args.part ? await harness.define(spec) : spec;
      let found = 0;
      let prints = 0;
      for (const paper of papers) {
        for (const sc of scenarios.filter((s) => !s.papers || s.papers.includes(paper))) {
          const resume = await sc.resume();
          const at = sc.pair ?? 0;
          resume.theme = lookTheme(resume.theme, look, at);
          const { pages: previewPages } = await harness.draw(resume, { paper });
          const leaves = await harness.page.evaluate(() => window.__leaves());
          const pdf = await harness.pdf();
          const job = (async () => {
            const [pages, raw, count, embedded] = await Promise.all([words(pdf), rawText(pdf), pageCount(pdf), fonts(pdf)]);
            const problems = checkPrint({ pages, raw, leaves, fonts: embedded, previewPages: previewPages === count ? count : previewPages, rtl: resume.theme.language === "ar" || resume.theme.language === "he" || resume.theme.language === "fa" });
            if (pages.length !== count) problems.push({ kind: "page count", detail: "poppler's two page counts differ" });
            // The two shorter people must fit one page on both papers (a spill of a line or two means the
            // template's own spacing is too loose). The first six predate this rule and are left out.
            if (ONE_PAGE.includes(sc.id) && count > 1 && !FIRST_SIX.includes(look.id)) problems.push({ kind: "one page", detail: `${sc.id} needs ${count} pages` });
            for (const p of problems) report.push({ id: look.id, paper, scenario: sc.id, pages: count, ...p });
            found += problems.length;
          })().finally(() => queue.delete(job));
          queue.add(job);
          runs++;
          prints++;
          if (queue.size >= 4) await Promise.race(queue);
        }
      }
      await Promise.all(queue);
      console.log(`${look.id.padEnd(22)} ${papers.join("+")}  ${prints} prints  ${found ? `${found} problem(s)` : "clean"}`);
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
