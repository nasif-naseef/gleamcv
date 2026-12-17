// What a person does, as small steps the tests share. Each waits for what it needs to see
// (never a fixed pause), so a slow machine makes a test slower, not flaky.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect } from "vitest";
import { ROOT } from "./site.js";

export const section = (page, name) => page.getByRole("navigation", { name: "Sections" }).getByRole("button", { name });
export const stage = (page) => page.getByRole("region", { name: "Your page" });

// The whole saved library, read from localStorage.
export const saved = (page) =>
  page.evaluate(() => {
    const index = JSON.parse(localStorage.getItem("resumes:index") || "null");
    const read = (id) => JSON.parse(localStorage.getItem(id === "main" ? "resume:v2" : `resume:v2:${id}`) || "null");
    return { index, resumes: Object.fromEntries((index?.items ?? [{ id: "main" }]).map((i) => [i.id, read(i.id)])), keys: Object.keys(localStorage).sort() };
  });
export const activeResume = async (page) => {
  const s = await saved(page);
  return s.resumes[s.index?.active ?? "main"];
};
// Puts a resume into storage before the app opens (for visits "with a saved resume").
export async function seed(context, resume, key = "resume:v2") {
  await context.addInitScript(
    ([k, v]) => {
      if (location.protocol === "https:" && window.top === window && !sessionStorage.getItem("seeded")) {
        localStorage.setItem(k, v);
        sessionStorage.setItem("seeded", "1");
      }
    },
    [key, JSON.stringify(resume)]
  );
}

// The landing page's "Start my resume", then "What is this resume for?".
export async function startFromLanding(page, choice = /My next job/) {
  await page.getByRole("link", { name: "Start my resume" }).first().click();
  await page.getByRole("button", { name: choice }).click();
  await expect.poll(() => page.getByLabel("Your name").isVisible()).toBe(true);
}
export const writeAbout = async (page, name, role) => {
  await page.getByLabel("Your name").fill(name);
  await page.getByLabel("What do you do?").fill(role);
};
export async function writeJob(page, title, company) {
  await section(page, "Experience").click();
  await page.getByRole("heading", { level: 1, name: "Where have you made a difference?" }).waitFor();
  await page.getByLabel("Job title").fill(title);
  await page.getByLabel("Company").fill(company);
}

// The number the page shows for how many printed pages the resume makes.
export const previewPages = async (page) => Number.parseInt(await page.locator(".page-count").first().textContent(), 10);

// A tool from the top bar (on a phone, from the menu): "Look", "Save as PDF", "Cover letter"...
export async function tool(page, name) {
  const menu = page.getByRole("button", { name: "Menu", exact: true });
  if (await menu.isVisible()) {
    await menu.click();
    await page.locator("#phone-menu").getByRole("button", { name, exact: true }).click();
  } else {
    await page.locator(".bar-right").getByRole("button", { name, exact: true }).click();
  }
}

// The engine's example resumes (engine/examples/<mode>.json hold a backup file; this is the resume in it).
export const example = (mode = "professional") => JSON.parse(readFileSync(join(ROOT, "engine/examples", `${mode}.json`), "utf8")).resume;

// ---- printing ----
// Headless Chrome has no print window, so the page's print call is caught: the editor prints through
// a hidden frame (react-to-print), and `print()` on that frame is replaced to keep what it would
// have printed. `printedPdf` then prints exactly that document to a PDF, with the page's own print
// styles. Call `catchPrint` on the context before any page opens.
export const catchPrint = (context) =>
  context.addInitScript(() => {
    if (window.top !== window) return;
    const own = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, "contentWindow");
    Object.defineProperty(HTMLIFrameElement.prototype, "contentWindow", {
      configurable: true,
      get() {
        const w = own.get.call(this);
        try {
          if (w && !w.__caught) {
            w.__caught = true;
            w.print = () => {
              window.__printed = { html: w.document.documentElement.outerHTML, title: w.document.title };
            };
          }
        } catch {
          // A frame from elsewhere: leave it alone.
        }
        return w;
      },
    });
  });

// Check, then save: the top bar's Save as PDF opens the check, the panel's button prints.
export async function saveAsPdf(page) {
  await tool(page, "Save as PDF");
  await page.getByRole("main", { name: "Editor" }).getByRole("button", { name: "Save as PDF" }).click();
  await page.waitForFunction(() => window.__printed, null, { timeout: 15_000 });
  return page.evaluate(() => window.__printed);
}

export async function printedPdf(context, origin, printed) {
  const sheet = await context.newPage();
  try {
    await sheet.goto(`${origin}/robots.txt`);
    await sheet.evaluate((html) => {
      document.open();
      document.write(html);
      document.close();
    }, printed.html);
    // The written page fetches its stylesheets again, and until they are in it prints blank.
    await sheet.waitForFunction(() => document.readyState === "complete" && [...document.querySelectorAll('link[rel="stylesheet"]')].every((l) => l.sheet));
    await sheet.evaluate(async () => {
      document.body.getBoundingClientRect(); // lays the page out, so the fonts it needs start loading
      await document.fonts.ready;
      await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
    });
    return await sheet.pdf({ preferCSSPageSize: true, printBackground: true });
  } finally {
    await sheet.close();
  }
}

// ---- the keyboard ----
// What has focus, and whether a person could see it: the element, or the wrapper that shows it (a
// field in its box), must look different focused than not (an outline or a ring drawn as a shadow).
export const focusState = (page) =>
  page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el === document.body || el === document.documentElement) return { lost: true };
    const nodes = [el, el.parentElement, el.parentElement?.parentElement, el.parentElement?.parentElement?.parentElement].filter(Boolean);
    const look = () =>
      // The handle of the phone's sheet draws its ring round its ::before.
      [...nodes.map((n) => getComputedStyle(n)), getComputedStyle(el, "::before")].map((s) => {
        return [s.outlineStyle, s.outlineWidth, s.outlineColor, s.boxShadow, s.borderColor].join("|");
      });
    const focused = look();
    const rect = el.getBoundingClientRect();
    const named = el.getAttribute("aria-label") || el.labels?.[0]?.innerText || el.innerText || el.getAttribute("placeholder") || el.tagName;
    el.blur();
    const plain = look();
    el.focus({ focusVisible: true });
    const ring = focused.some((value, i) => value !== plain[i]) && focused.some((v) => !/^none\|/.test(v) || /\d/.test(v.split("|")[3] ?? ""));
    return { lost: false, ring, name: named.trim().slice(0, 60), tag: el.tagName.toLowerCase(), inView: rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.right > 0 && rect.top < innerHeight && rect.left < innerWidth, same: document.activeElement === el };
  });

// Presses Tab (up to `limit` times) until the focused thing's name matches, checking at every
// stop that focus is on something, in view, and drawn. Returns every stop, for the failure message.
export async function tabTo(page, match, { limit = 60, back = false } = {}) {
  const stops = [];
  for (let i = 0; i < limit; i++) {
    await page.keyboard.press(back ? "Shift+Tab" : "Tab");
    // After a key press focus may take a moment to land; a stop that stays lost is reported by the caller.
    await expect.poll(async () => !(await focusState(page)).lost).toBe(true);
    const now = await focusState(page);
    stops.push(now);
    if (!now.lost && (typeof match === "string" ? now.name === match : match.test(now.name))) return stops;
  }
  throw new Error(`Tab never reached ${match}. Stops: ${stops.map((s) => s.name).join(" > ")}`);
}

// ---- any screen ----
// Opens a screen of the editor by its id (app/src/ui/registry.js), the way the browser's Back
// button does: a history entry the app keeps under "shortlist", then popstate (the engine prints
// the cover letter the same way; app/src/ui/README.md and write/letter.test.jsx guard the shape).
export async function showView(page, view, title) {
  await page.evaluate((id) => {
    history.pushState({ ...history.state, shortlist: { view: id, params: {} } }, "", location.href);
    dispatchEvent(new PopStateEvent("popstate", { state: history.state }));
  }, view);
  await page.getByRole("heading", { level: 1, name: title }).waitFor();
}
