// What a person does, as small steps the tests share. Each waits for what it needs to see
// (never a fixed pause), so a slow machine makes a test slower, not flaky.
import { expect } from "vitest";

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
      if (!sessionStorage.getItem("seeded")) {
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
