import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mount, seed } from "./testing";

// Every spring's target, so the test can see whether the page was sent to a section.
const aimed = vi.hoisted(() => []);
vi.mock("./spring", () => ({
  spring: (apply) => ({ value: 0, set: (v) => apply(v, 0), to: (v) => aimed.push(v), stop() {} }),
}));

beforeEach(() => {
  localStorage.clear();
  aimed.length = 0;
  window.history.replaceState(null, "", "/");
});

describe("the page when a resume opens", () => {
  it("starts at the top of its page whichever section it opens on, and scrolls to a section only when the person moves to it", async () => {
    seed();
    const user = userEvent.setup();
    mount({ initial: { view: "write/education" } });
    await waitFor(() => expect(document.querySelector("[data-panel-heading]")).not.toBeNull());
    await new Promise((r) => setTimeout(r, 30));
    expect(aimed).toEqual([]);
    // Moving to another section is the person's own choice: that one does scroll.
    const before = aimed.length;
    await user.click(within(screen.getByRole("navigation", { name: "Sections" })).getByRole("button", { name: "Skills" }));
    await waitFor(() => expect(aimed.length).toBeGreaterThan(before));
  });
});
