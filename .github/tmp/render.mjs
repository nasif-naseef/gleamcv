// Temporary: prints the professional example in every template's own look,
// and shows which text crosses the right margin in the long-word check.
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
const TEMPLATE_IDS = ["rail", "card", "columns", "timetable", "label", "steno", "classic", "banner", "ledger", "boxed", "accent", "sidebar"];
const base = JSON.parse(readFileSync("engine/examples/professional.json", "utf8"));
const r = base.resume ?? base;
const report = [];
for (const id of TEMPLATE_IDS) {
  const file = `out/${id}.json`;
  writeFileSync(file, JSON.stringify({ ...r, theme: { template: id, language: r.theme?.language ?? "en" } }));
  const res = JSON.parse(execFileSync("node", ["engine/cli.js", "render", file, "--out", `out/${id}.pdf`, "--json"]).toString());
  report.push({ id, pages: res.pages, match: res.match });
  console.log(id, res.pages, res.match);
}
// Dealt style ideas, printed: three seeds, three cards each, plus nudged hands.
const { deal, applyStyleFile } = await import("./lib/styles.js");
const hands = [["calm-harbour-12", []], ["brisk-meadow-47", []], ["noble-river-83", []], ["calm-harbour-12", ["quieter", "serif"]], ["calm-harbour-12", ["bolder", "warmer"]]];
for (const [seed, nudges] of hands) {
  const { cards } = deal({ seed, nudges, mode: "professional" });
  for (const card of cards) {
    const file = `out/idea-${seed}-${nudges.join("-") || "plain"}-${card.code}.json`;
    writeFileSync(file, JSON.stringify(r));
    await applyStyleFile(file, card);
    const res = JSON.parse(execFileSync("node", ["engine/cli.js", "render", file, "--out", file.replace(".json", ".pdf"), "--json"]).toString());
    report.push({ id: file, label: card.label, thesis: card.thesis, pages: res.pages, match: res.match, card });
    console.log("IDEA", card.label, card.thesis, res.pages, res.match);
  }
}
writeFileSync("out/report.json", JSON.stringify(report, null, 2));

const seed = JSON.parse(readFileSync("engine/test/fixtures/seed.json", "utf8"));
const word = "Internationalisierungsverantwortlicherhackathongewinner";
for (const [mode, template] of [["student", "auto"], ["professional", "auto"], ["professional", "steno"]]) {
  const file = `out/long-${mode}-${template}.json`;
  writeFileSync(file, JSON.stringify({ ...seed, mode, theme: { template, size: "large", margins: "wide", language: "de" }, achievements: [`Winner, ${word}`], skills: [...seed.skills, word] }));
  execFileSync("node", ["engine/cli.js", "render", file, "--out", file.replace(".json", ".pdf"), "--json"]);
  const doc = await getDocument({ data: new Uint8Array(readFileSync(file.replace(".json", ".pdf"))), disableFontFace: true, verbosity: 0 }).promise;
  const page = await doc.getPage(1);
  const { items, styles } = await page.getTextContent();
  const width = page.view[2];
  const over = items.filter((i) => i.str?.trim() && i.transform[4] + i.width > width - 57).map((i) => ({ str: i.str, x: i.transform[4], w: i.width, font: styles[i.fontName]?.fontFamily, size: i.transform[0] }));
  console.log("LONG", mode, template, width, JSON.stringify(over));
  const fonts = new Set(items.map((i) => styles[i.fontName]?.fontFamily));
  console.log("FONTS", [...fonts]);
}
