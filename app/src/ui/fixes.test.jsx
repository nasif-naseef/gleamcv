import { act, renderHook, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mount, seed } from "./testing";
import { useScheme } from "./theme";

// Things the first review found, each with the smallest way to see it again.
beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
  window.history.replaceState(null, "", "/");
});
afterEach(() => {
  vi.restoreAllMocks();
  delete window.matchMedia;
});

const readBlob = (blob) =>
  new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.readAsText(blob);
  });

describe("backups are of what is on screen", () => {
  it("'Save a backup now' on a full device saves the latest text, not the last copy that reached storage", async () => {
    seed();
    const user = userEvent.setup();
    mount();
    await screen.findByRole("heading", { name: /made a difference/i });
    const real = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function setItem(key, value) {
      if (key.startsWith("resume:v2")) throw new DOMException("full", "QuotaExceededError");
      return real.call(this, key, value);
    });
    const title = screen.getByLabelText("Job title");
    await user.clear(title);
    await user.type(title, "Edited again");
    const saved = [];
    URL.createObjectURL = vi.fn((blob) => saved.push(blob) && "blob:test");
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    await user.click(await screen.findByRole("button", { name: "Save a backup now" }));
    const file = JSON.parse(await readBlob(saved[0]));
    expect(file.resume.experience[0].postname).toBe("Edited again");
  });
});

describe("opening Start keeps nothing until there is something to keep", () => {
  it("writes no resume, list or job list on a first visit, so reloading asks the question again", async () => {
    mount({ initial: { view: "start" } });
    await screen.findByRole("heading", { name: "What is this resume for?" });
    await act(async () => {});
    expect(localStorage.getItem("resume:v2")).toBeNull();
    expect(localStorage.getItem("resumes:index")).toBeNull();
    expect(localStorage.getItem("jobs:v1")).toBeNull();
  });

  it("keeps the answer, even when it is the one the page starts with", async () => {
    const user = userEvent.setup();
    mount({ initial: { view: "start" } });
    await user.click(await screen.findByRole("button", { name: /My next job/ }));
    expect(JSON.parse(localStorage.getItem("resume:v2")).mode).toBe("professional");
  });
});

describe("the section bar", () => {
  it("moves focus to the new section's heading, so the next Tab is its first field", async () => {
    seed();
    const user = userEvent.setup();
    mount();
    await screen.findByRole("heading", { name: /made a difference/i });
    await user.click(within(screen.getByRole("navigation", { name: "Sections" })).getByRole("button", { name: "Education" }));
    const heading = await screen.findByRole("heading", { level: 1, name: /study/i });
    expect(heading).toHaveFocus();
  });
});

describe("the light or dark button", () => {
  const device = (dark) => {
    window.matchMedia = vi.fn((query) => ({ matches: dark && query.includes("prefers-color-scheme: dark"), media: query, addEventListener() {}, removeEventListener() {} }));
  };

  it("goes back to following the device when it is flipped back", () => {
    device(true);
    const { result } = renderHook(() => useScheme());
    expect(result.current.scheme).toBe("dark");
    act(() => result.current.toggle());
    expect(result.current.scheme).toBe("light");
    expect(localStorage.getItem("shortlist:theme")).toBe("light");
    act(() => result.current.toggle());
    expect(result.current.scheme).toBe("dark");
    expect(result.current.pick).toBeNull();
    expect(localStorage.getItem("shortlist:theme")).toBeNull();
    expect(document.documentElement.hasAttribute("data-theme")).toBe(false);
  });
});

describe("notices", () => {
  const ready = () => screen.findByRole("heading", { name: /made a difference/i });

  it("sit in the panel, not over the page, and storage notices can be hidden (the bar keeps saying so)", async () => {
    const user = userEvent.setup();
    mount({ blocked: true });
    await ready();
    const notices = screen.getByRole("region", { name: "Notices" });
    expect(notices.closest(".panel")).not.toBeNull();
    await user.click(within(notices).getByRole("button", { name: "Hide this message" }));
    expect(screen.queryByRole("region", { name: "Notices" })).toBeNull();
    expect(document.querySelector(".saved")).toHaveTextContent(/Not kept/);
  });

  it("do not let the choice between two tabs' copies be hidden", async () => {
    seed();
    mount();
    await ready();
    const text = JSON.stringify({ info: { name: "Their Copy" } });
    localStorage.setItem("resume:v2", text);
    act(() => window.dispatchEvent(new StorageEvent("storage", { key: "resume:v2", newValue: text, storageArea: localStorage })));
    const notices = await screen.findByRole("region", { name: "Notices" });
    expect(within(notices).queryByRole("button", { name: "Hide this message" })).toBeNull();
    await waitFor(() => expect(within(notices).getByRole("button", { name: "Keep mine" })).toBeInTheDocument());
  });
});
