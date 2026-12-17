import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { emptyResume } from "../../resume/model";
import { toPlainText } from "../../resume/plaintext";
import { mount, seed } from "../testing";
import { MARK, exampleFor, exampleParts, exampleResume, isExample, isExampleText, withExample } from "./example";

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const blank = (mode = "professional") => ({ ...emptyResume(), mode });
const samples = () => [...document.querySelectorAll(".resume [data-sample]")];

describe("the faint example (helper)", () => {
  it("has sample text for each audience, and a whole sample resume for pictures", () => {
    for (const mode of ["student", "professional", "developer"]) {
      expect(exampleFor(mode).info.name).toBeTruthy();
      const r = exampleResume(mode);
      expect(r.mode).toBe(mode);
      expect(r.experience.length).toBeGreaterThan(0);
      expect(isExampleText(r.info.name)).toBe(false);
    }
    expect(exampleFor("student").info.name).not.toBe(exampleFor("developer").info.name);
  });

  it("says a part is still the sample until it has the person's own words", () => {
    const r = blank();
    expect(exampleParts(r)).toEqual(["name", "headline", "summary", "contact", "experience", "skills", "education"]);
    r.info.name = "Sam";
    r.skills = ["Welding"];
    expect(isExample(r, "name")).toBe(false);
    expect(isExample(r, "skills")).toBe(false);
    expect(isExample(r, "headline")).toBe(true);
    // A job with only whitespace is still empty.
    r.experience = [{ ...r.experience[0], company: "  " }];
    expect(isExample(r, "experience")).toBe(true);
    r.experience = [{ ...r.experience[0], company: "Acme" }];
    expect(isExample(r, "experience")).toBe(false);
  });

  it("shows projects only to students and tech, and not for a hidden section", () => {
    expect(isExample(blank("professional"), "projects")).toBe(false);
    expect(isExample(blank("student"), "projects")).toBe(true);
    expect(isExample(blank("developer"), "projects")).toBe(true);
    const hidden = blank("student");
    hidden.sections.hidden = ["projects", "education"];
    expect(isExample(hidden, "projects")).toBe(false);
    expect(isExample(hidden, "education")).toBe(false);
  });

  it("marks every sample string, leaves the person's own parts alone, and does not change the resume", () => {
    const r = blank("student");
    r.info.name = "Sam Lee";
    const before = JSON.stringify(r);
    const shown = withExample(r);
    expect(JSON.stringify(r)).toBe(before);
    expect(shown.info.name).toBe("Sam Lee");
    expect(shown.info.subtitle.startsWith(MARK)).toBe(true);
    expect(shown.experience[0].expdesc.split("\n").every((l) => l.startsWith(MARK))).toBe(true);
    expect(shown.skills.every(isExampleText)).toBe(true);
    // A resume with every part written comes back as it is.
    const full = exampleResume("professional");
    full.sections.hidden = ["projects"];
    expect(withExample(full)).toBe(full);
  });
});

const source = (path) => readFileSync(join(process.cwd(), "app/src", path), "utf8");

describe("the faint example on the page", () => {
  it("shows grey sample parts on an empty page, for screen readers as an example, never in storage", async () => {
    mount({ initial: { view: "write/about" } });
    await screen.findByRole("heading", { name: /who are you/i });
    expect(samples().length).toBeGreaterThan(3);
    for (const el of samples()) expect(el).toHaveAttribute("aria-hidden", "true");
    expect(document.querySelector(".stage")).toHaveAccessibleDescription(/example/i);
    expect(document.querySelector(".resume h1").textContent).toContain("Maya Okafor");
    expect(localStorage.length).toBe(0);
  });

  it("drops a part's sample as soon as the person writes it, and keeps the sample out of everything they save or send", async () => {
    const user = userEvent.setup();
    mount({ initial: { view: "write/about" } });
    await screen.findByRole("heading", { name: /who are you/i });
    await user.type(screen.getByLabelText("Your name"), "Sam Lee");
    const h1 = document.querySelector(".resume h1");
    expect(h1.textContent).toBe("Sam Lee");
    expect(h1).not.toHaveAttribute("data-sample");
    expect(h1).not.toHaveAttribute("aria-hidden");
    expect(samples().some((el) => el.closest(".r-section"))).toBe(true);
    // storage
    const stored = localStorage.getItem("resume:v2");
    expect(stored).not.toContain(MARK);
    expect(stored).not.toContain("Ledgerline");
    expect(stored).not.toContain("Maya");
    // text, backup and the live session all read the real resume
    const saved = JSON.parse(stored);
    expect(toPlainText(saved)).not.toContain("Ledgerline");
    expect(saved.experience.every((e) => !e.company)).toBe(true);
  });

  it("shows the whole faint page on Look, Check and Import while the resume is empty, and a sample letter that is never printed", async () => {
    for (const view of ["look", "check", "import"]) {
      localStorage.clear();
      const { unmount } = mount({ initial: { view } });
      await waitFor(() => expect(samples().length).toBeGreaterThan(3));
      expect(document.querySelector(".stage .resume h1").textContent).toContain("Maya Okafor");
      expect(document.querySelector(".sheet-empty")).toBeNull();
      expect(localStorage.length).toBe(0);
      unmount();
    }
    mount({ initial: { view: "letter" } });
    await screen.findByRole("heading", { level: 1 });
    expect(samples().length).toBeGreaterThan(3);
    expect(document.querySelector(".stage .l-body").textContent).toContain("I am applying for");
    expect(localStorage.length).toBe(0);
    const box = screen.getByLabelText("Letter");
    (await import("@testing-library/react")).fireEvent.change(box, { target: { value: "Hello." } });
    expect(samples()).toHaveLength(0);
  });

  it("restyles the faint page on Look when another colour is chosen", async () => {
    const user = userEvent.setup();
    mount({ initial: { view: "look" } });
    await waitFor(() => expect(samples().length).toBeGreaterThan(3));
    const before = document.querySelector(".stage .resume").getAttribute("style");
    // The Look screen is its own file, so it can arrive after the page does.
    const colours = await screen.findAllByRole("radio", { name: /colour|blue|green|red|teal|violet|orange|amber|rose/i });
    await user.click(colours[3] ?? screen.getAllByRole("radio")[3]);
    expect(samples().length).toBeGreaterThan(3);
    expect(document.querySelector(".stage .resume").getAttribute("style")).not.toBe(before);
  });

  it("is not on Look or Check once the person has written something of their own", async () => {
    seed();
    mount({ initial: { view: "look" } });
    await screen.findByRole("heading", { name: /look/i });
    expect(samples()).toHaveLength(0);
  });

  it("disappears from the whole page once there is a name and one real entry", async () => {
    const user = userEvent.setup();
    mount({ initial: { view: "write/about" } });
    await screen.findByRole("heading", { name: /who are you/i });
    await user.type(screen.getByLabelText("Your name"), "Sam Lee");
    expect(samples().length).toBeGreaterThan(0);
    await user.click(within(screen.getByRole("navigation", { name: "Sections" })).getByRole("button", { name: "Experience" }));
    await user.type(await screen.findByLabelText("Job title"), "Barista");
    await waitFor(() => expect(samples()).toHaveLength(0));
  });

  it("is left out of print and out of the page count", () => {
    expect(source("ui/print.css")).toMatch(/\[data-sample\]\s*{\s*display:\s*none\s*!important/);
    expect(source("component/preview/Paper.jsx")).toContain('querySelectorAll("[data-sample]")');
  });
});
