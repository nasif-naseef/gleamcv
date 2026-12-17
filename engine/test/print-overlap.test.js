// Prints a resume that runs onto a second page in every layout, and a spread of
// worlds, and fails when two words land on top of each other. The page counts
// were right while text overlapped: a grid column paints a section that splits
// across pages over the next one. Needs dist/ and a Chromium-based browser,
// like render.test.js.
import { afterAll, describe, expect, it } from "vitest";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readResumeFile } from "../lib/resume-file.js";
import { render } from "../lib/render.js";
import { LAYOUT_IDS, TEMPLATES } from "../dist/model.js";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

const { resume: seed } = await readResumeFile(new URL("./fixtures/seed.json", import.meta.url).pathname);
const dir = mkdtempSync(join(tmpdir(), "gleamcv-overlap-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

// Four jobs and three projects with bullets of two lines: two to three pages, with a section split across a break.
const companies = ["Ledgerline Payments International Holdings", "Tillpoint", "Northbank", "Harbourworks"];
const long = {
  ...seed,
  experience: companies.map((company, i) => ({
    postname: ["Principal Engineering Manager", "Director of Platform", "Senior Engineer", "Engineer"][i],
    company,
    from: `${2022 - 4 * i}`,
    to: i ? `${2026 - 4 * i}` : "Present",
    expdesc: Array.from({ length: 4 }, (_, n) => `Delivered milestone ${n + 1} for the ${company} platform, reducing cost by **${10 + n * 7}%** and mentoring three engineers on the team.`).join("\n"),
  })),
  projects: Array.from({ length: 3 }, (_, i) => ({
    name: `Project ${i + 1}: Open-source reliability toolkit`,
    link: `github.com/example/project-${i}`,
    tech: "Go, Rust, Kubernetes, PostgreSQL, Terraform",
    desc: "Maintainer of a toolkit used by many teams.\nWrote the plugin system and a 200-page manual.",
  })),
  education: [
    { school: "University of Leeds", course: "MEng Computer Science with Industrial Experience", from: "2001", to: "2005", ach: "First-class honours\nPrize for best final-year project" },
    { school: "Imperial College London", course: "MSc Advanced Computing", from: "2005", to: "2006", ach: "Distinction" },
  ],
  skills: ["Go", "Rust", "Kubernetes", "PostgreSQL", "Kafka", "Terraform", "gRPC", "Redis", "Python", "TypeScript", "AWS", "Observability", "Incident response", "Mentoring", "System design", "SQL"],
  achievements: ["Engineering Excellence Award 2021 for the settlement rebuild", "Keynote speaker at ReliabilityConf 2022, 1,200 attendees"],
};

// The layouts, and the middle world of each layout (a world is a look on one of them).
const worlds = LAYOUT_IDS.map((base) => {
  const ids = Object.values(TEMPLATES).filter((t) => t.base === base && t.id !== base).map((t) => t.id);
  return ids[Math.floor(ids.length / 2)];
}).filter(Boolean);

// Every word's box on every page, in PDF points: the baseline up to the font
// size, and the item's width shared out over its words by letter count. A
// bullet is drawn as a mark of its own on the line's first word, so marks with
// no letter or digit are left out.
async function words(path) {
  const doc = await getDocument({ data: new Uint8Array(readFileSync(path)), disableFontFace: true, verbosity: 0 }).promise;
  try {
    const found = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const { items } = await (await doc.getPage(n)).getTextContent();
      for (const item of items) {
        const [, , , size, x, y] = item.transform;
        for (const m of item.str.matchAll(/\S*[\p{L}\p{N}]\S*/gu)) {
          const left = x + (item.width * m.index) / item.str.length;
          const right = x + (item.width * (m.index + m[0].length)) / item.str.length;
          found.push({ page: n, text: m[0], left, right, bottom: y, top: y + Math.abs(size) });
        }
      }
    }
    return found;
  } finally {
    await doc.loadingTask.destroy();
  }
}

// Boxes that share more than TOUCH points both ways. A font's box is taller and
// wider than its ink, so words that merely touch (or sit a point into each other) pass.
const TOUCH = 2;
function overlaps(found) {
  const hits = [];
  for (let i = 0; i < found.length; i++) {
    for (let j = i + 1; j < found.length; j++) {
      const a = found[i];
      const b = found[j];
      if (a.page !== b.page) continue;
      const across = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const down = Math.min(a.top, b.top) - Math.max(a.bottom, b.bottom);
      if (across > TOUCH && down > TOUCH) hits.push(`page ${a.page}: "${a.text}" over "${b.text}"`);
    }
  }
  return hits;
}

describe("a resume on two pages", () => {
  it.each([...LAYOUT_IDS, ...worlds])("prints no word on top of another in the %s look", async (template) => {
    const out = join(dir, `${template}.pdf`);
    const result = await render({ ...long, theme: { ...long.theme, template } }, { out, source: false });
    expect(result.pages).toBeGreaterThan(1);
    expect(result.match).toBe(true);
    expect(overlaps(await words(out))).toEqual([]);
  });
});
