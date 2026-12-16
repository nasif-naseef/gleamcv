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

// Runs axe on the page as it is, and returns the serious and critical findings in plain words.
async function findings(page) {
  // A colour that is still changing (a button taking its light or dark colour over a fifth of a second) is not
  // a finding: wait until every transition has ended. Animations that never end are left running.
  await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))));
  await page.evaluate(axeSource); // evaluated by the browser tools: the page's own policy refuses inline scripts
  const result = await page.evaluate(() => window.axe.run(document, { resultTypes: ["violations"] }));
  return result.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `${v.impact}: ${v.id} (${v.help}) on ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}${v.nodes.length > 3 ? ` and ${v.nodes.length - 3} more` : ""}. ${v.helpUrl}`);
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
  ["letter", "Write a cover letter"],
  ["jobs", "Where have you sent it?"],
  ["resumes", "Your resumes"],
  ["share", "Share as a link"],
];

describe.each(["desktop", "phone"])("axe, %s", (size) => {
  test("every screen of the editor, dark and light", async () => {
    const v = await visitor(env, { size });
    await seed(v.context, example());
    const page = await v.open("/");
    await see.visible(stage(page).getByRole("heading", { level: 1 }));
    const bad = [];
    for (const [view, title] of [...VIEWS, ["write/projects", "What have you made?"]]) {
      await showView(page, view, title);
      for (const scheme of SCHEMES) {
        await page.emulateMedia({ colorScheme: scheme });
        await expect.poll(() => page.evaluate(() => document.documentElement.dataset.theme ?? "") , { timeout: 5000 }).not.toBe("sentinel");
        for (const f of await findings(page)) bad.push(`${view} (${scheme}): ${f}`);
      }
    }
    expect(bad).toEqual([]);
    expect(v.problems).toEqual([]);
    await v.close();
  });

  test("the look screen with more options open, the check with faults, and the editor with a notice", async () => {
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
  ])("%s, dark and light", async (_, path) => {
    const v = await visitor(env, { size });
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
