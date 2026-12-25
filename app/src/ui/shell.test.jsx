import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_SECTION, resolveView, SECTIONS, VIEW_IDS, VIEWS, viewComponent } from "./registry";
import { mount, sampleResume, seed } from "./testing";

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});
afterEach(() => vi.restoreAllMocks());

const heading = () => document.querySelector("h1[data-panel-heading]");
const section = (name) => within(screen.getByRole("navigation", { name: "Sections" })).getByRole("button", { name });
const opened = (text) => waitFor(() => expect(heading()).toHaveTextContent(text));

describe("the view registry", () => {
  it("has one entry per view, each with a title and a loader", () => {
    for (const id of ["start", "look", "check", "saved", "import", "connect", "review", "changes", "letter", "jobs", "resumes", "share"]) expect(VIEW_IDS).toContain(id);
    for (const { id } of SECTIONS) expect(VIEW_IDS).toContain(`write/${id}`);
    for (const id of VIEW_IDS) {
      expect(typeof VIEWS[id].title).toBe("string");
      expect(VIEWS[id].title.length).toBeGreaterThan(0);
      expect(typeof VIEWS[id].load).toBe("function");
    }
  });

  it("loads every view as a component with a default export", async () => {
    for (const id of VIEW_IDS) {
      const module = await VIEWS[id].load();
      expect(typeof module.default, id).toBe("function");
    }
  });

  it("makes each lazy component once, so React keeps it between renders", () => {
    expect(viewComponent("look")).toBe(viewComponent("look"));
  });

  it("turns 'write' into the section last used and refuses unknown names", () => {
    expect(resolveView("write")).toBe(`write/${DEFAULT_SECTION}`);
    expect(resolveView("write", "skills")).toBe("write/skills");
    expect(resolveView("nothing")).toBeNull();
    expect(resolveView("toString")).toBeNull();
  });
});

describe("moving between views", () => {
  it("opens writing on Experience and puts the section bar's marker there", async () => {
    seed();
    mount();
    await opened("made a difference");
    expect(section("Experience")).toHaveAttribute("aria-current", "page");
    expect(section("Skills")).not.toHaveAttribute("aria-current");
  });

  it("moves focus to the new heading, announces it and pushes one history entry", async () => {
    seed();
    const user = userEvent.setup();
    mount();
    await opened("made a difference");
    const before = window.history.length;
    await user.click(screen.getByRole("button", { name: "Look" }));
    await opened("Choose a look");
    expect(heading()).toHaveFocus();
    expect(document.querySelector("[data-announce]")).toHaveTextContent("Choose a look");
    expect(window.history.length).toBe(before + 1);
  });

  it("goes back to writing with Escape, and keeps the section the person was in", async () => {
    seed();
    const user = userEvent.setup();
    mount();
    await opened("made a difference");
    await user.click(section("Skills"));
    await opened("good at");
    await user.click(screen.getByRole("button", { name: "Look" }));
    await opened("Choose a look");
    await user.keyboard("{Escape}");
    await opened("good at");
  });

  it("does not take Escape away from an open dialog", async () => {
    seed();
    const user = userEvent.setup();
    mount();
    await user.click(screen.getByRole("button", { name: "Look" }));
    await opened("Choose a look");
    const dialog = document.body.appendChild(Object.assign(document.createElement("div"), { role: "dialog" }));
    await user.keyboard("{Escape}");
    expect(heading()).toHaveTextContent("Choose a look");
    dialog.remove();
  });

  it("makes the browser's Back button go to the screen before", async () => {
    seed();
    const user = userEvent.setup();
    mount();
    await opened("made a difference");
    await user.click(section("Education"));
    await opened("Where did you study");
    await user.click(screen.getByRole("button", { name: "Look" }));
    await opened("Choose a look");
    act(() => window.history.back());
    await opened("Where did you study");
    expect(heading()).toHaveFocus();
    act(() => window.history.back());
    await opened("made a difference");
    act(() => window.history.forward());
    await opened("Where did you study");
  });

  it("starts on the Start screen with ?start in the address, and only there", async () => {
    const user = userEvent.setup();
    mount({ initial: { view: "start" } });
    await opened("What is this resume for?");
    expect(window.location.search).toBe("?start");
    await user.click(screen.getByRole("button", { name: /my next job/i }));
    await opened("who are you");
    expect(window.location.search).toBe("");
  });
});

describe("the bars and the page", () => {
  it("links the logo to the landing page, or to the website on this computer's copy", async () => {
    seed();
    mount();
    await opened("made a difference");
    // jsdom's address is localhost: this computer's copy.
    expect(screen.getByRole("link", { name: "GleamCV, home" }).getAttribute("href")).toMatch(/^https:\/\/.*\/welcome\/$/);
  });

  it("gives the page's scrolling area a keyboard stop, named for what it is", async () => {
    seed();
    mount();
    await opened("made a difference");
    const stage = screen.getByRole("region", { name: "Your page" });
    expect(stage).toHaveAttribute("tabindex", "0");
  });

  it("holds the same tools in the phone menu as the top-right bar holds on a desktop", async () => {
    seed();
    const user = userEvent.setup();
    mount();
    await opened("made a difference");
    const bar = within(document.querySelector(".bar-right"));
    const menu = document.getElementById("phone-menu");
    expect(menu).toHaveAttribute("hidden");
    await user.click(screen.getByRole("button", { name: "Menu" }));
    expect(menu).not.toHaveAttribute("hidden");
    for (const name of ["Look", "Connect AI", "Cover letter", "Save as PDF"]) {
      expect(bar.getByRole("button", { name })).toBeInTheDocument();
      expect(within(menu).getByRole("button", { name })).toBeInTheDocument();
    }
    await user.click(within(menu).getByRole("button", { name: "Look" }));
    await opened("Choose a look");
    expect(menu).toHaveAttribute("hidden"); // choosing closes it
  });

  it("opens the cover letter from the top bar and goes back from the same button", async () => {
    seed();
    const user = userEvent.setup();
    mount();
    await opened("made a difference");
    const bar = within(document.querySelector(".bar-right"));
    await user.click(bar.getByRole("button", { name: "Cover letter" }));
    await opened("Write a cover letter");
    await user.click(bar.getByRole("button", { name: "Cover letter" }));
    await opened("made a difference");
  });

  it("switches light and dark by hand and remembers it", async () => {
    seed();
    const user = userEvent.setup();
    mount();
    await opened("made a difference");
    const before = document.documentElement.dataset.theme;
    await user.click(within(document.querySelector(".bar-right")).getByRole("button", { name: /dark|light/i }));
    await waitFor(() => expect(document.documentElement.dataset.theme).toBeTruthy());
    expect(document.documentElement.dataset.theme).not.toBe(before);
    expect(localStorage.getItem("shortlist:theme")).toBe(document.documentElement.dataset.theme);
  });

  it("colours the whole editor from the resume's colour", async () => {
    seed({ ...sampleResume, theme: { primary: "#b3261e" } }); // a red
    mount();
    await opened("made a difference");
    const hue = Number(document.documentElement.style.getPropertyValue("--h"));
    expect(hue).toBeGreaterThan(15);
    expect(hue).toBeLessThan(40);
  });
});

describe("the section bar when it scrolls sideways", () => {
  it("fades the edge that hides more sections", async () => {
    const width = vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(600);
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(300);
    seed(sampleResume);
    mount({ initial: { view: "write/about" } });
    const bar = await screen.findByRole("navigation", { name: "Sections" });
    await waitFor(() => expect(bar).toHaveAttribute("data-fade", "end"));
    bar.scrollLeft = 300;
    act(() => {
      bar.dispatchEvent(new Event("scroll"));
    });
    await waitFor(() => expect(bar).toHaveAttribute("data-fade", "start"));
    width.mockReturnValue(300);
    act(() => {
      bar.dispatchEvent(new Event("scroll"));
    });
    await waitFor(() => expect(bar).not.toHaveAttribute("data-fade"));
  });
});
