// Accessibility: axe-core on every screen, dark and light, at both widths. A serious or critical
// finding fails the test and names the rule, the element and where the rule is explained.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { start, visitor } from "./harness.js";
import { see } from "./see.js";
import { example, seed, showView, stage } from "./steps.js";

const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");

let env;
beforeAll(async () => (env = await start()));
afterAll(() => env?.stop());

// axe cannot work out the colour behind text that sits on a glass panel or the picture behind the page, and
// returns those as "incomplete". Those are measured here from the real pixels: the text is made see-through, the
// box it occupies is photographed (icons hidden too), and the text colour is laid over every pixel of that photograph.
const worstContrast = async ([png, fg]) => {
  const img = new Image();
  img.src = "data:image/png;base64," + png;
  await img.decode();
  const c = document.createElement("canvas");
  c.width = img.width; c.height = img.height;
  const g = c.getContext("2d");
  g.drawImage(img, 0, 0);
  const px = g.getImageData(0, 0, c.width, c.height).data;
  const lin = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const lum = (r, gr, b) => 0.2126 * lin(r) + 0.7152 * lin(gr) + 0.0722 * lin(b);
  let worst = Infinity;
  for (let i = 0; i < px.length; i += 4) {
    const a = fg[3];
    const mix = [0, 1, 2].map((k) => fg[k] * a + px[i + k] * (1 - a));
    const l1 = lum(...mix), l2 = lum(px[i], px[i + 1], px[i + 2]);
    worst = Math.min(worst, (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05));
  }
  return worst;
};

async function measuredContrast(page, nodes) {
  const decoder = await page.context().newPage(); // a blank page with no policy, only to read the photograph
  const bad = [];
  try {
    const found = await page.evaluate((selectors) => {
      const out = [];
      for (const sel of selectors) {
        const el = document.querySelector(sel);
        if (!el) continue;
        el.scrollIntoView({ block: "center", inline: "center" });
        const r = el.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) continue;
        if (!el.textContent.trim() && !el.value) continue; // no text to read (a field with only a placeholder)
        const style = getComputedStyle(el);
        // The computed colour may be written in any colour space: let a canvas turn it into plain sRGB.
        const px = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
        px.fillStyle = style.color;
        px.fillRect(0, 0, 1, 1);
        const m = [...px.getImageData(0, 0, 1, 1).data];
        m[3] /= 255;
        let opacity = 1;
        for (let e = el; e; e = e.parentElement) opacity *= Number(getComputedStyle(e).opacity);
        const size = parseFloat(style.fontSize);
        const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
        out.push({ sel, rect: { x: r.x, y: r.y, width: r.width, height: r.height }, fg: [m[0], m[1], m[2], m[3] * opacity], need: large ? 3 : 4.5 });
      }
      return out;
    }, nodes);
    if (!found.length) return bad;
    // Make all text see-through (a constructed style sheet: the page's policy refuses inline style elements).
    await page.evaluate(() => {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync("* { -webkit-text-fill-color: transparent !important; text-shadow: none !important; caret-color: transparent !important }\nsvg, img { visibility: hidden !important }");
      window.__seeThrough = sheet;
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    });
    try {
      for (const f of found) {
        // Scrolling may have moved things since: measure the box again just before the photograph.
        const rect = await page.evaluate((sel) => {
          const el = document.querySelector(sel);
          el.scrollIntoView({ block: "center", inline: "center" });
          // Turned or slanted text (the tilted sample page in the landing page's 3D scene) does not sit in an upright box.
          for (let e = el; e; e = e.parentElement) {
            if (getComputedStyle(e).perspective !== "none") return null; // a 3D scene moves with the scroll
            const t = getComputedStyle(e).transform;
            if (t === "none") continue;
            const m = t.match(/-?[\d.e-]+/g).map(Number);
            if (t.startsWith("matrix3d") || Math.abs(m[1]) > 0.001 || Math.abs(m[2]) > 0.001) return null;
          }
          // The box the words occupy (not the whole element, which can hold an icon or a swatch of the same colour).
          let r = el.getBoundingClientRect();
          const words = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim());
          if (words.length) {
            const rects = words.flatMap((n) => { const range = document.createRange(); range.selectNodeContents(n); return [...range.getClientRects()]; }).filter((q) => q.width > 0 && q.height > 0);
            if (rects.length) {
              const x0 = Math.min(...rects.map((q) => q.left)), y0 = Math.min(...rects.map((q) => q.top));
              r = { x: x0, y: y0, width: Math.max(...rects.map((q) => q.right)) - x0, height: Math.max(...rects.map((q) => q.bottom)) - y0, right: Math.max(...rects.map((q) => q.right)), bottom: Math.max(...rects.map((q) => q.bottom)) };
            }
          }
          // A drop-down keeps its arrow at the end of the box: leave that part out.
          if (el.tagName === "SELECT") r = { x: r.x, y: r.y, width: r.width - 36, height: r.height, right: r.right - 36, bottom: r.bottom };
          // Keep a margin of a fifth of the height all round, so the rounded corners of a button show no
          // background that is not behind its text.
          const d = Math.min(r.width, r.height) * 0.2;
          // Text that something else covers, or that is cut off, cannot be read at all: nothing to measure.
          const top = document.elementFromPoint(Math.min(Math.max(r.x + r.width / 2, 0), innerWidth - 1), Math.min(Math.max(r.y + r.height / 2, 0), innerHeight - 1));
          if (!top || !(el === top || el.contains(top) || top.contains(el))) return null;
          const x = Math.max(0, r.x + d), y = Math.max(0, r.y + d);
          return { x, y, width: Math.min(r.right - d, innerWidth) - x, height: Math.min(r.bottom - d, innerHeight) - y };
        }, f.sel);
        if (!rect || rect.width < 1 || rect.height < 1) continue;
        const png = (await page.screenshot({ clip: rect, animations: "allow" })).toString("base64");
        const worst = await decoder.evaluate(worstContrast, [png, f.fg]).catch(() => null);
        if (worst !== null && worst < f.need) bad.push(`serious: color-contrast, measured ${worst.toFixed(2)} where ${f.need} is needed, on ${f.sel}`);
      }
    } finally {
      await page.evaluate(() => (document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== window.__seeThrough)));
    }
  } finally {
    await decoder.close();
  }
  return bad;
}

// Runs axe on the page as it is, and returns the serious and critical findings in plain words.
async function findings(page) {
  // A colour that is still changing (a button taking its light or dark colour over a fifth of a second) is not
  // a finding: wait until every transition has ended. Animations that never end are left running.
  await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))));
  await page.evaluate(axeSource); // evaluated by the browser tools: the page's own policy refuses inline scripts
  const result = await page.evaluate(() => window.axe.run(document, { resultTypes: ["violations", "incomplete"] }));
  const out = result.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `${v.impact}: ${v.id} (${v.help}) on ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}${v.nodes.length > 3 ? ` and ${v.nodes.length - 3} more` : ""}. ${v.helpUrl}`);
  const unsure = result.incomplete.filter((v) => v.id === "color-contrast").flatMap((v) => v.nodes.filter((n) => n.target.length === 1).map((n) => n.target[0]));
  if (unsure.length) out.push(...(await measuredContrast(page, unsure)));
  // The page must not scroll sideways: on a phone that is a page wider than the screen.
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (wide > 0) out.push(`serious: the page is ${wide}px wider than the window, so it scrolls sideways`);
  return out;
}

// The editor follows the device; the landing and privacy pages have their own switch.
const SCHEMES = ["dark", "light"];

// Every screen of the editor: [id, heading].
const VIEWS = [
  ["start", "What is this resume for?"],
  ["write/about", "First, who are you?"],
  ["write/experience", "Where have you made a difference?"],
  ["write/skills", "What are you good at?"],
  ["write/education", "Where did you study?"],
  ["write/more", "Anything to be proud of?"],
  ["look", "Choose a look"],
  ["check", /to fix|Ready to save/],
  ["saved", "Nice. What next?"],
  ["import", "Bring in an old resume"],
  ["connect", "Connect your AI"],
  ["review", /./],
  ["changes", "Your changes"],
  ["letter", "Write a cover letter"],
  ["jobs", "Jobs you are applying for"],
  ["resumes", "Your resumes"],
  ["share", "Share as a link"],
];

describe.each(["desktop", "phone"])("axe, %s", (size) => {
  test("every screen of the editor, dark and light", { timeout: 300_000 }, async () => {
    const v = await visitor(env, { size });
    await seed(v.context, example());
    const page = await v.open("/");
    await see.visible(stage(page).getByRole("heading", { level: 1 }));
    const bad = [];
    for (const [view, title] of [...VIEWS, ["write/projects", "What have you made?"]]) {
      await showView(page, view, title);
      for (const scheme of SCHEMES) {
        await page.emulateMedia({ colorScheme: scheme });
        await expect.poll(() => page.evaluate(() => matchMedia("(prefers-color-scheme: dark)").matches)).toBe(scheme === "dark");
        for (const f of await findings(page)) bad.push(`${view} (${scheme}): ${f}`);
      }
    }
    expect(bad).toEqual([]);
    expect(v.problems).toEqual([]);
    await v.close();
  });

  test("the look screen with more options open, the check with faults, and the editor with a notice", { timeout: 300_000 }, async () => {
    const v = await visitor(env, { size });
    const page = await v.open("/?start");
    await page.getByRole("button", { name: /My next job/ }).click(); // a nearly empty resume: the check has faults
    await page.getByRole("heading", { level: 1, name: "First, who are you?" }).waitFor();
    const bad = [];
    const run = async (label) => {
      for (const scheme of SCHEMES) {
        await page.emulateMedia({ colorScheme: scheme });
        for (const f of await findings(page)) bad.push(`${label} (${scheme}): ${f}`);
      }
    };
    await run("empty about");
    await page.getByLabel("Your name").fill("Ada Quill"); // a page with nothing on it has no check yet
    await showView(page, "check", /to fix/);
    await run("check with faults");
    await showView(page, "look", "Choose a look");
    await page.locator(".look-more summary").click();
    await run("look, more options");
    expect(bad).toEqual([]);
    expect(v.problems).toEqual([]);
    await v.close();
  });

  test.each([
    ["the landing page", "/welcome/"],
    ["the privacy page", "/welcome/privacy"],
    ["the terms page", "/welcome/terms"],
  ])("%s, dark and light", async (_, path) => {
    // Reduced motion: the landing page's floating samples stand still while the colours are photographed.
    const v = await visitor(env, { size, reducedMotion: "reduce" });
    const page = await v.open(path);
    await page.getByRole("heading", { level: 1 }).waitFor();
    const bad = [];
    for (const scheme of SCHEMES) {
      await page.evaluate((s) => (document.documentElement.dataset.theme = s), scheme);
      for (const f of await findings(page)) bad.push(`${path} (${scheme}): ${f}`);
    }
    expect(bad).toEqual([]);
    expect(v.problems).toEqual([]);
    await v.close();
  });

  test("a shared resume and a link that does not open", async () => {
    const v = await visitor(env, { size });
    const { deflateRawSync } = await import("node:zlib");
    const backup = { format: "shortlist", version: 1, name: "Shared", resume: example() };
    const hash = `#r=1${Buffer.from(deflateRawSync(Buffer.from(JSON.stringify(backup)))).toString("base64url")}`;
    const page = await v.open(`/${hash}`);
    await see.visible(page.getByRole("main", { name: "Shared resume" }));
    const bad = [];
    for (const scheme of SCHEMES) {
      await page.emulateMedia({ colorScheme: scheme });
      for (const f of await findings(page)) bad.push(`shared (${scheme}): ${f}`);
    }
    const broken = await v.open("/#r=1broken");
    await see.visible(broken.getByRole("status").filter({ hasText: /link/i }));
    for (const scheme of SCHEMES) {
      await broken.emulateMedia({ colorScheme: scheme });
      for (const f of await findings(broken)) bad.push(`broken link (${scheme}): ${f}`);
    }
    expect(bad).toEqual([]);
    await v.close();
  });
});
