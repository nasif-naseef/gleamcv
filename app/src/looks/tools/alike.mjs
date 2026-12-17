// The look-alike check, by picture: page one of every template is printed with the same person and
// shrunk to a grey thumbnail, and the templates are compared two by two. The closest pairs are
// listed, closest first. (The test in looks.test.js already forbids two templates that share their
// head, body, section and entry parts; this finds the ones that look alike for other reasons.)
//
//   npm run looks:alike                         every template
//   npm run looks:alike -- --ids quiet,band     some templates
//   npm run looks:alike -- --top 15 --min 12    list 15 pairs; exit 1 if the closest is under 12
//
// The score is the mean grey-level difference of the two thumbnails, 0 to 255. Two copies of one
// template score 0. A different layout with the same colours usually scores above 10.
import { openHarness } from "./server.mjs";
import { parseArgs } from "./args.mjs";
import { thumbnail } from "./pdf.mjs";
import { closestPairs } from "./similarity.js";

export async function alike(argv = process.argv.slice(2), harness) {
  const args = parseArgs(argv);
  const own = !harness;
  harness ??= await openHarness();
  try {
    const looks = await harness.tool("select", args);
    const thumbs = [];
    for (const look of looks) {
      const resume = await harness.tool("person", args.person ?? "pm");
      // One fixed colour, so the score is about the layout and not the colour.
      resume.theme = { ...resume.theme, template: look.id, styles: { [look.id]: { primary: "#1f4e79", secondary: "#b3502b", fontFamily: look.pairs[0][1] } } };
      await harness.draw(resume, { paper: "a4" });
      thumbs.push({ id: look.id, ...(await thumbnail(await harness.pdf())) });
    }
    const pairs = closestPairs(thumbs);
    const top = Number(args.top ?? 10);
    console.log(`${thumbs.length} templates, ${pairs.length} pairs. Closest ${Math.min(top, pairs.length)}:`);
    for (const p of pairs.slice(0, top)) console.log(`  ${p.score.toFixed(1).padStart(5)}  ${p.a}  ${p.b}`);
    const min = args.min === undefined ? 0 : Number(args.min);
    return pairs.filter((p) => p.score < min);
  } finally {
    if (own) await harness.close();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  alike()
    .then((tooClose) => {
      if (tooClose.length) console.log(`\n${tooClose.length} pair(s) under the minimum.`);
      process.exit(tooClose.length ? 1 : 0);
    })
    .catch((e) => {
      console.error(e.stack ?? e.message);
      process.exit(2);
    });
}
