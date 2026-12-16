// The fit check: does "fit to page" do what it says in a real browser?
//
//   npm run looks:fit                        every template on A4 and Letter
//   npm run looks:fit -- --ids quiet,band    some templates
//
// A resume is padded with bullet lines until it just spills onto a second page (and then three
// lines further). fitToPage must answer with a change that takes a page off, as the preview counts
// it, and the printed PDF must then have the same, shorter, page count. It also lists every
// template where nothing allowed was enough, which is not an error. The resume as it first spills over
// is also printed and checked for a first page that stops short of the foot.
import { openHarness } from "./server.mjs";
import { parseArgs } from "./args.mjs";
import { pageCount, words } from "./pdf.mjs";
import { gapAtFoot } from "./checks.mjs";

const LINES = [
  "Rewrote the intake form so a request takes two steps instead of five",
  "Ran weekly reviews with design and support, and cut the open bug list in half",
  "Trained four new colleagues and wrote the guide the team still uses today",
];

export async function fitCheck(argv = process.argv.slice(2), harness) {
  const args = parseArgs(argv);
  const papers = args.paper === "a4" || args.paper === "letter" ? [args.paper] : ["a4", "letter"];
  const own = !harness;
  harness ??= await openHarness();
  const problems = [];
  const none = [];
  let ok = 0;
  try {
    const looks = await harness.tool("select", args);
    for (const look of looks) {
      for (const paper of papers) {
        for (const extra of [0, 3]) {
          const person = await harness.tool("person", "pm");
          person.theme = { ...person.theme, template: look.id, primary: look.colours[0][0], secondary: look.colours[0][1], fontFamily: look.pairs[0][1] };
          // As the editor holds it: the template's look is already on, so a change to the theme sticks.
          const resume = await harness.tool("prepare", person, paper);
          const job = resume.experience[0];
          const lines = job.expdesc ? job.expdesc.split("\n") : [];
          let tipped = -1;
          for (let n = 0; n < 40; n++) {
            job.expdesc = [...lines, ...Array.from({ length: n }, (_, i) => LINES[i % LINES.length])].join("\n");
            if ((await harness.draw(resume, { paper })).pages > 1) {
              tipped = n;
              break;
            }
          }
          const tag = `${look.id} ${paper} +${extra}`;
          if (tipped < 0) {
            problems.push(`${tag}: could not make the resume spill onto a second page`);
            continue;
          }
          job.expdesc = [...lines, ...Array.from({ length: tipped + extra }, (_, i) => LINES[i % LINES.length])].join("\n");
          const before = (await harness.draw(resume, { paper })).pages;
          // The page that has just tipped over must still fill its first page (a column that would not split once left it empty).
          for (const gap of gapAtFoot(await words(await harness.pdf()))) problems.push(`${tag}: ${gap}`);
          const change = await harness.tool("fit", resume, paper);
          if (!change) {
            none.push(tag);
            continue;
          }
          const fitted = { ...resume, theme: { ...resume.theme, ...change } };
          const after = await harness.draw(fitted, { paper });
          const printed = await pageCount(await harness.pdf());
          if (!(after.pages < before)) problems.push(`${tag}: the change ${JSON.stringify(change)} left ${after.pages} pages (was ${before})`);
          else if (printed !== after.pages) problems.push(`${tag}: preview ${after.pages} pages, PDF ${printed}`);
          else ok++;
        }
      }
      console.log(`${look.id.padEnd(22)} done`);
    }
    console.log(`\n${ok} fitted and printed the same page count; ${none.length} had no change that is enough${none.length ? ` (${none.join(", ")})` : ""}.`);
    for (const p of problems) console.log(`  ${p}`);
    if (harness.errors.length) console.log(`The page reported ${harness.errors.length} error(s), first: ${harness.errors[0]}`);
    return problems;
  } finally {
    if (own) await harness.close();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  fitCheck()
    .then((problems) => process.exit(problems.length ? 1 : 0))
    .catch((e) => {
      console.error(e.stack ?? e.message);
      process.exit(2);
    });
}
