// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { CATALOGUE, SCAN } from "./fixtures/catalogue.js";
import { score } from "./fixtures/score.js";
import { nodePdf } from "./fixtures/node.js";
import { readFiles } from "./readFile.js";
import { understand } from "./understand.js";
import { applyParts } from "./apply.js";
import { emptyResume } from "../resume/model.js";

// The proof: invented people laid out in thirty different ways, each read and scored for the share of names,
// dates, employers, titles and points that landed in the right place. The floors below are what the reader
// scores today (as a share of 1). A change that makes any file worse fails here; a change that makes one better
// should raise its floor.
const FLOOR = {
  "pdf-one-column-title-first": 1, "pdf-one-column-german-slashes": 1, "pdf-one-column-french-company-first": 1, "pdf-one-column-spanish-inline": 1,
  "pdf-one-column-portuguese-stacked": 1, "pdf-one-column-dutch-centred": 1, "pdf-one-column-italian-years-only": 1, "pdf-one-column-dash-bullets": 1,
  "pdf-sidebar-english": 1, "pdf-sidebar-german": 1, "pdf-two-columns-spanish": 1, "pdf-date-column-dutch": 1, "pdf-table-french": 1, "pdf-table-english": 1,
  "pdf-linkedin-save-to-pdf": 1, "pdf-linkedin-save-to-pdf-two": 1, "pdf-odd-dates": 1, "pdf-two-languages": 1, "pdf-three-pages": 1,
  "pdf-no-bullet-marks": 1, "pdf-no-bullet-marks-indented": 1, "pdf-no-bullet-marks-dates-inline": 1, "pdf-two-flowing-columns": 1, "docx-label-table": 1, "pdf-small-print-spanish": 1,
  "docx-styles": 1, "docx-styles-german": 1, "docx-plain": 1, "docx-plain-english-two": 1, "docx-sidebar-table": 1, "docx-date-table": 1,
  "linkedin-zip": 1, "linkedin-zip-spanish": 1, "linkedin-csv-files": 1,
};

// Words that are formatting or connectors, not content: they may be taken out of a line.
const FORMAT = new Set(
  `to bis a à au al até ate tot until years year months month jahre jahr monate monat ans an mois anos ano años año meses mes anni anno mesi jaar jaren maanden maand linkedin personal page of von de di sur
   position company period poste entreprise période titel firma zeitraum`.split(/\s+/)
);
const words = (text) => (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []);

async function run(fixture) {
  const { files, truth } = await fixture.make();
  const doc = await readFiles(files, nodePdf);
  const result = understand(doc);
  const resume = applyParts(emptyResume(), result.parts, { language: result.language, other: result.unplaced.map((u) => u.text) });
  return { doc, result, resume, truth, ...score(applyParts(emptyResume(), result.parts, { language: result.language }), truth) };
}

describe("the proof set", () => {
  it("has at least 25 fixtures, of every kind", () => {
    expect(CATALOGUE.length).toBeGreaterThanOrEqual(25);
    const kinds = new Set(CATALOGUE.map((f) => f.id.split("-")[0]));
    expect([...kinds].sort()).toEqual(["docx", "linkedin", "pdf"]);
    for (const id of Object.keys(FLOOR)) expect(CATALOGUE.some((f) => f.id === id)).toBe(true);
    for (const f of CATALOGUE) expect(FLOOR[f.id], f.id).toBeGreaterThan(0);
  });

  it.each(CATALOGUE.map((f) => [f.id, f]))("reads %s at least as well as before", async (id, fixture) => {
    const r = await run(fixture);
    expect(r.share, r.misses.join("\n")).toBeGreaterThanOrEqual(FLOOR[id]);
  });

  it.each(CATALOGUE.map((f) => [f.id, f]))("keeps every word of %s somewhere", async (id, fixture) => {
    const { doc, result } = await run(fixture);
    const keptWords = (
      [
        ...result.parts.flatMap((p) => [p.title, p.heading, p.text, ...Object.values(p.info ?? {}), ...(p.tags ?? []), ...(p.entries ?? []).flatMap((e) => Object.values(e.fields))]),
        ...result.unplaced.map((u) => u.text),
      ].flatMap((t) => words(t ?? ""))
    );
    const kept = { has: (w) => keptWords.includes(w) || keptWords.join("").includes(w) };
    const source = doc.lines?.length
      ? doc.lines.flatMap((l) => words(l.text))
      : Object.values(doc.tables).flatMap((t) => t.flatMap((row) => Object.values(row).flatMap(words)));
    // LinkedIn's tables carry columns we do not use (industry, confirmed, dates of change): only text that appears on a resume counts.
    const ignored = doc.kind === "linkedin" ? new Set(["yes", "no", "mobile", "software", "2024", "01"]) : new Set();
    const lost = [...new Set(source)].filter((w) => !kept.has(w) && !FORMAT.has(w) && !ignored.has(w) && !/^\d{1,2}$/.test(w));
    expect(lost).toEqual([]);
  });

  it("refuses a picture of a page with a plain message", async () => {
    const { files } = await SCAN.make();
    await expect(readFiles(files, nodePdf)).rejects.toMatchObject({ code: "scan", title: expect.stringContaining("picture of a page") });
  });

  it("sends nothing anywhere while reading", async () => {
    const calls = [];
    const seen = { fetch: globalThis.fetch, xhr: globalThis.XMLHttpRequest, beacon: globalThis.navigator?.sendBeacon, ws: globalThis.WebSocket };
    globalThis.fetch = (...a) => (calls.push(["fetch", String(a[0])]), Promise.reject(new Error("no network")));
    globalThis.XMLHttpRequest = class { open(...a) { calls.push(["xhr", a[1]]); } send() {} };
    globalThis.WebSocket = class { constructor(u) { calls.push(["ws", u]); } };
    if (globalThis.navigator) globalThis.navigator.sendBeacon = (u) => (calls.push(["beacon", u]), false);
    try {
      for (const id of ["pdf-sidebar-english", "docx-styles", "linkedin-zip", "pdf-linkedin-save-to-pdf"]) await run(CATALOGUE.find((f) => f.id === id));
    } finally {
      Object.assign(globalThis, { fetch: seen.fetch, XMLHttpRequest: seen.xhr, WebSocket: seen.ws });
      if (globalThis.navigator) globalThis.navigator.sendBeacon = seen.beacon;
    }
    expect(calls).toEqual([]);
  });
});
