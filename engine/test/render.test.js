// These start a real browser and print real PDFs through the built app, the
// way users get them. They need dist/ (npm run build:engine at the repo root)
// and a Chromium-based browser (see lib/browser.js; GLEAMCV_CHROME works).
import "./tmp-watch.setup.js"; // TEMPORARY
import { afterAll, describe, expect, it } from "vitest";
import { createServer } from "node:http";
import { mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright-core";
import { readResumeFile } from "../lib/resume-file.js";
import { pages, render } from "../lib/render.js";
import { extractText, countPdfPages, listFonts } from "../lib/text.js";
import { openInEditor } from "../lib/open.js";
import { launchBrowser } from "../lib/browser.js";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

// The page width and the right edge of the furthest-right text on page 1, in PDF points.
async function rightEdge(path) {
  const doc = await getDocument({ data: new Uint8Array(readFileSync(path)), disableFontFace: true, verbosity: 0 }).promise;
  try {
    const page = await doc.getPage(1);
    const { items } = await page.getTextContent();
    const edge = Math.max(...items.filter((i) => i.str?.trim()).map((i) => i.transform[4] + i.width));
    return { width: page.view[2], edge };
  } finally {
    await doc.loadingTask.destroy();
  }
}

const seedPath = new URL("./fixtures/seed.json", import.meta.url).pathname;
const { resume: seed } = await readResumeFile(seedPath);
// The fixture's own look, without the note of which template it was made for,
// so a test's size and margins apply to whatever template it prints.
const { styledFor: _for, styles: _styles, ...look } = seed.theme;
const dir = mkdtempSync(join(tmpdir(), "gleamcv-test-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

// A resume long enough to need more than one page.
const long = {
  ...seed,
  experience: Array.from({ length: 9 }, (_, i) => ({
    ...seed.experience[i % 2],
    company: `Company ${i + 1}`,
    expdesc: "Shipped a feature used by thousands of people every day.\nCut costs by a third with a rewrite.\nMentored two engineers.",
  })),
};

describe.each(["student", "professional", "developer"])("%s mode", (mode) => {
  it("prints a one-page PDF whose page count matches the preview", async () => {
    const out = join(dir, `${mode}.pdf`);
    const result = await render({ ...seed, mode }, { out });
    expect(result).toMatchObject({ pages: 1, previewPages: 1, match: true });
    expect(statSync(out).size).toBeGreaterThan(5_000);
    expect(await countPdfPages(out)).toBe(1);
  });

  it("keeps a word too long for its column inside the right margin", async () => {
    const out = join(dir, `${mode}-long-word.pdf`);
    const theme = { ...look, size: "large", margins: "wide", language: "de" };
    const word = "Internationalisierungsverantwortlicherhackathongewinner";
    await render({ ...seed, mode, theme, achievements: [`Winner, ${word}`], skills: [...seed.skills, word] }, { out });
    const { width, edge } = await rightEdge(out);
    // Wide margins are 76px = 57pt; allow a little for rounding.
    expect(width - edge).toBeGreaterThan(50);
  });

  it("titles the PDF with the person's name, as the editor does", async () => {
    const out = join(dir, `${mode}-title.pdf`);
    await render({ ...seed, mode }, { out });
    const doc = await getDocument({ data: new Uint8Array(readFileSync(out)), verbosity: 0 }).promise;
    expect((await doc.getMetadata()).info.Title).toBe("Jane Doe");
    await doc.loadingTask.destroy();
  });

  it("embeds the resume's own font, not a fallback", async () => {
    const out = join(dir, `${mode}-font.pdf`);
    await render({ ...seed, mode }, { out });
    expect(await listFonts(out)).toContain("InstrumentSans-Regular");
  });

  it("embeds a world's own heading font", async () => {
    const out = join(dir, `${mode}-head-font.pdf`);
    await render({ ...seed, mode, theme: { ...seed.theme, template: "broadsheet" } }, { out });
    expect((await listFonts(out)).join(" ")).toMatch(/LibreFranklin/i);
  });

  // Education prints after Experience in Professional and Student-with-order;
  // in Developer it is a side-column section, so Experience (main) is used there.
  it("starts a section on a new page, and the preview agrees", async () => {
    const id = mode === "developer" ? "experience" : "education";
    const order = mode === "developer" ? null : ["experience", "education", "skills", "projects", "certificates", "achievements"];
    const sections = { ...seed.sections, order, newPage: [id] };
    const without = await render({ ...seed, mode, sections: { ...sections, newPage: [] } });
    const result = await render({ ...seed, mode, sections }, { out: join(dir, `${mode}-new-page.pdf`) });
    expect(without.pages).toBe(1);
    expect(result).toMatchObject({ pages: 2, previewPages: 2, match: true });
    const { pages: text } = await extractText(join(dir, `${mode}-new-page.pdf`));
    expect(text[1]).toMatch(mode === "developer" ? /Experience/i : /Education/i);
  });

  it("ignores a new page asked for in Developer's side column", async () => {
    if (mode !== "developer") return;
    const result = await render({ ...seed, mode, sections: { ...seed.sections, newPage: ["skills", "education"] } });
    expect(result).toMatchObject({ pages: 1, previewPages: 1, match: true });
  });

  it("matches the preview on a multi-page resume too", async () => {
    const result = await render({ ...long, mode }, { out: join(dir, `${mode}-long.pdf`) });
    expect(result.pages).toBeGreaterThan(1);
    expect(result.match).toBe(true);
  });
});

describe("pages", () => {
  it("agrees with the printed PDF without writing one", async () => {
    expect(await pages(seed)).toEqual({ pages: 1, paper: "a4" });
    expect((await pages(long)).pages).toBe((await render(long)).pages);
  });
});

describe("the resume inside the PDF", () => {
  it("opens again as the same resume, and --no-source leaves it out", async () => {
    const out = join(dir, "source.pdf");
    const result = await render(seed, { out, name: "Main" });
    expect(result.source).toBe(true);
    const back = await readResumeFile(out);
    expect(back).toMatchObject({ format: "pdf", name: "Main" });
    expect(back.resume).toEqual((await readResumeFile(seedPath)).resume);

    const bare = join(dir, "bare.pdf");
    await render(seed, { out: bare, source: false });
    await expect(readResumeFile(bare)).rejects.toThrow(/no GleamCV resume data/);
    // The text an ATS reads is the same with or without it.
    expect((await extractText(out)).pages).toEqual((await extractText(bare)).pages);
  });
});

describe("text", () => {
  it("gets the words back out of the PDF", async () => {
    const out = join(dir, "text.pdf");
    await render(seed, { out });
    const { pages: text } = await extractText(out);
    expect(text).toHaveLength(1);
    expect(text[0]).toContain("Jane Doe");
    expect(text[0]).toContain("Cut invoice failures by 40% with a new retry pipeline.");
    expect(text[0]).toContain("jane@example.com");
  });
});

// A template is chosen apart from the mode, so check each one off its own mode:
// the PDF must still match the preview's page count.
describe.each([
  ["student", "columns"],
  ["developer", "card"],
  ["professional", "columns"],
  ["professional", "timetable"],
  ["student", "label"],
  ["professional", "steno"],
  ["developer", "classic"],
  ["student", "banner"],
  ["professional", "ledger"],
  ["developer", "boxed"],
  ["student", "accent"],
  ["professional", "sidebar"],
  // Worlds: a look on one of the layouts, some with their own heading font.
  ["professional", "broadsheet"],
  ["developer", "seed-packet"],
  ["student", "wine-label"],
  ["professional", "tailors-label"],
])("%s mode with the %s template", (mode, template) => {
  it("prints a PDF whose page count matches the preview", async () => {
    const out = join(dir, `${mode}-${template}.pdf`);
    const result = await render({ ...seed, mode, theme: { ...seed.theme, template } }, { out });
    expect(result.match).toBe(true);
    expect(await countPdfPages(out)).toBe(result.pages);
  });

  it("keeps a word too long for its column inside the right margin", async () => {
    const out = join(dir, `${mode}-${template}-long-word.pdf`);
    const theme = { ...look, template, size: "large", margins: "wide", language: "de" };
    const word = "Internationalisierungsverantwortlicherhackathongewinner";
    await render({ ...seed, mode, theme, achievements: [`Winner, ${word}`], skills: [...seed.skills, word] }, { out });
    const { width, edge } = await rightEdge(out);
    expect(width - edge).toBeGreaterThan(50);
  });

  it("keeps the preview's page count over several pages", async () => {
    const out = join(dir, `${mode}-${template}-long.pdf`);
    const result = await render({ ...long, mode, theme: { ...long.theme, template } }, { out });
    expect(result.pages).toBeGreaterThan(1);
    expect(result.match).toBe(true);
    expect(await countPdfPages(out)).toBe(result.pages);
  });
});

describe("a very large resume", () => {
  it.each(["student", "professional", "developer"])("keeps the preview's page count and every line in the %s layout", async (mode) => {
    const experience = Array.from({ length: 100 }, (_, i) => ({
      postname: `Role ${i}`,
      company: `Company ${i}`,
      from: "2010",
      to: "2011",
      expdesc: Array.from({ length: 6 }, (_, j) => `Bullet ${j} of role ${i} with enough words to wrap onto a second line.`).join("\n"),
    }));
    const out = join(dir, `large-${mode}.pdf`);
    const result = await render({ ...seed, mode, experience }, { out });
    expect(result.pages).toBeGreaterThan(10);
    expect(result.match).toBe(true);
    const text = (await extractText(out)).pages.join("\n");
    expect(text).toContain("Role 99");
    expect(text).toMatch(/•Bullet 5 of role 99/);
  }, 60000);
});

describe("bullets in the text layer", () => {
  it.each(["student", "professional", "developer"])("puts a real bullet before each bullet line in the %s layout", async (mode) => {
    const resume = { ...seed, mode, experience: [{ postname: "Engineer", company: "Acme", from: "2020", to: "Present", expdesc: "First bullet that is long enough to wrap onto a second line when the column is narrow, as many real bullets do.\nSecond bullet." }] };
    const out = join(dir, `bullets-${mode}.pdf`);
    await render(resume, { out });
    const text = (await extractText(out)).pages.join("\n");
    expect(text).toMatch(/•First bullet/);
    expect(text).toMatch(/•Second bullet\./);
  });
});

describe("international text", () => {
  // The parser reads the PDF's text layer: accented and non-Latin letters must
  // come back as the same characters, not as pieces or boxes.
  const names = ["Álvaro García-López", "Zoë Müller", "Łukasz Wójcik", "Søren Ångström", "Çağlar Şahin"];
  it.each(["student", "professional", "developer"])("keeps accents intact in the %s layout", async (mode) => {
    const resume = {
      ...seed,
      mode,
      info: { ...seed.info, name: names[0], address: "São Paulo, Brasil", contact: "+34 612 345 678" },
      experience: [{ postname: "Ingeniero de Software", company: "Universitat de Barcelona", from: "2020", to: "Present", expdesc: names.join(", ") }],
    };
    const out = join(dir, `intl-${mode}.pdf`);
    await render(resume, { out });
    const text = (await extractText(out)).pages.join("\n").normalize("NFC");
    for (const phrase of [names[0], "São Paulo, Brasil", "Universitat de Barcelona", ...names]) expect(text).toContain(phrase);
    expect(text).not.toMatch(/[\uFFFD\u25A1]/);
  });
});

describe("cover letter", () => {
  it("prints the letter, and refuses when there is none", async () => {
    const withLetter = { ...seed, letter: { ...seed.letter, company: "Acme", greeting: "Dear team,", body: "I would like to apply.", closing: "Kind regards," } };
    const out = join(dir, "letter.pdf");
    const result = await render(withLetter, { out, doc: "letter" });
    expect(result).toMatchObject({ pages: 1, match: true });
    const { pages: text } = await extractText(out);
    expect(text[0]).toContain("I would like to apply.");
    expect(text[0]).not.toContain("EXPERIENCE");
    await expect(render(seed, { doc: "letter" })).rejects.toThrow(/no cover letter/);
  });
});

// The name on the resume that is open, read from storage: the editor's field labels belong to the writing screens.
const openName = (page) =>
  page.evaluate(() => {
    const index = JSON.parse(localStorage.getItem("resumes:index"));
    const key = index.active === "main" ? "resume:v2" : `resume:v2:${index.active}`;
    return JSON.parse(localStorage.getItem(key))?.info?.name ?? "";
  });

describe("open", () => {
  it("serves the editor with the file imported once, as a new resume", async () => {
    const server = await openInEditor(seedPath, { launch: false });
    const browser = await launchBrowser();
    try {
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
      await page.goto(server.url);
      await expect.poll(() => openName(page)).toBe("Jane Doe");
      await page.reload();
      const index = await page.evaluate(() => JSON.parse(localStorage.getItem("resumes:index")));
      expect(index.items).toHaveLength(2); // the empty first resume and the imported one, not a second copy
      expect(index.items[1].name).toBe("Jane Doe (imported)");
    } finally {
      await browser.close();
      await server.close();
    }
  });

  it("shows what changed against the previous version, with Keep and Undo", async () => {
    const before = readFileSync(seedPath, "utf8");
    const server = await openInEditor(seedPath, { launch: false, before: before.replace("Jane Doe", "Jane Roe") });
    expect(server.review).toBe(true);
    const browser = await launchBrowser();
    try {
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
      await page.goto(server.url);
      const panel = page.getByRole("region", { name: /to review/i });
      await expect.poll(() => panel.getByText("About you › name changed").count()).toBe(1);
      await panel.getByRole("button", { name: /undo: about you › name/i }).click();
      await expect.poll(() => openName(page)).toBe("Jane Roe");
    } finally {
      await browser.close();
      await server.close();
    }
  });

  it("won't serve files outside the app", async () => {
    const server = await openInEditor(seedPath, { launch: false });
    try {
      const response = await fetch(new URL("../../package.json", server.url).href.replace("/../..", "/%2e%2e/%2e%2e"));
      expect([403, 404]).toContain(response.status);
    } finally {
      await server.close();
    }
  });

  it("answers bad requests without going down, and only to its own host name", async () => {
    const server = await openInEditor(seedPath, { launch: false });
    const { request } = await import("node:http");
    const get = (path, host) =>
      new Promise((resolve, reject) => {
        const { port } = new URL(server.url);
        request({ host: "127.0.0.1", port, path, headers: host ? { host } : {} }, (res) => {
          res.resume();
          res.on("end", () => resolve(res.statusCode));
        })
          .on("error", reject)
          .end();
      });
    try {
      expect(await get("/%E0%A4%A")).toBe(400); // a broken %-escape used to crash the process
      expect(await get("/index.html%00.png")).toBe(400);
      expect(await get("/", "evil.example.com")).toBe(421); // DNS rebinding: wrong Host
      expect(await get("/", "localhost:1")).toBe(421);
      expect(await get("/")).toBe(200); // still up, and the real name works
      expect((await fetch(server.url)).headers.get("x-content-type-options")).toBe("nosniff");
    } finally {
      await server.close();
    }
  });
});

// Letter is 612 x 792 pt, A4 595.3 x 841.9 pt. Each mode, both papers, with a
// long resume so the page breaks (and their count) are checked too.
describe.each(["student", "professional", "developer"])("paper size, %s mode", (mode) => {
  it.each([
    ["a4", 595.28, 841.89],
    ["letter", 612, 792],
  ])("prints on %s with the preview's page count", async (paper, width, height) => {
    const out = join(dir, `${mode}-${paper}.pdf`);
    const result = await render({ ...long, mode, theme: { ...long.theme, paper } }, { out });
    expect(result).toMatchObject({ paper, match: true });
    expect(result.pageSize.width).toBeCloseTo(width, 0);
    expect(result.pageSize.height).toBeCloseTo(height, 0);
    expect(result.pages).toBeGreaterThan(1);
  });
});

describe("paper option", () => {
  it("overrides the file's paper for pages and render", async () => {
    const out = join(dir, "override.pdf");
    const result = await render({ ...seed, theme: { ...seed.theme, paper: "a4" } }, { out, paper: "letter" });
    expect(result.paper).toBe("letter");
    expect(result.pageSize.width).toBeCloseTo(612, 0);
    const counted = await pages(long, { paper: "letter" });
    expect(counted.paper).toBe("letter");
  });

  it("prints the cover letter on the same paper", async () => {
    const letter = { ...seed, letter: { ...seed.letter, body: "Dear team,\n\nI would like to apply." } };
    const result = await render({ ...letter, theme: { ...letter.theme, paper: "letter" } }, { out: join(dir, "cl.pdf"), doc: "letter" });
    expect(result.pageSize.width).toBeCloseTo(612, 0);
    expect(result.match).toBe(true);
  });
});

describe("a resume from someone else's file", () => {
  // Printing must not call any address the file names, and a dead one must not stop it.
  it("prints without fetching the picture or the colour image it names", async () => {
    const hits = [];
    const listener = createServer((req, res) => {
      hits.push(req.url);
      res.statusCode = 404;
      res.end();
    });
    await new Promise((resolve) => listener.listen(0, "127.0.0.1", resolve));
    try {
      const url = `http://127.0.0.1:${listener.address().port}`;
      const resume = { ...seed, info: { ...seed.info, photourl: `${url}/photo.png` }, theme: { ...seed.theme, secondary: `url(${url}/colour.png)` } };
      const result = await render(resume, { out: join(dir, "hostile.pdf") });
      expect(result).toMatchObject({ pages: 1, match: true });
      expect(hits).toEqual([]);
    } finally {
      await new Promise((resolve) => listener.close(resolve));
    }
  });
});
