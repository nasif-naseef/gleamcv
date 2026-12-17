import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { mount } from "../testing";

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/?start");
});

const ready = () => screen.findByRole("heading", { name: "What is this resume for?" });
const pageName = () => document.querySelector(".resume h1")?.textContent ?? "";

describe("Start", () => {
  it("shows each choice's example and template on the page while it is hovered or focused, then puts the page back", async () => {
    const user = userEvent.setup();
    mount({ initial: { view: "start" } });
    await ready();
    const before = pageName();
    expect(before).toContain("Maya");
    const first = screen.getByRole("button", { name: /first job or internship/ });
    await user.hover(first);
    await waitFor(() => expect(pageName()).toContain("Priya"));
    const root = document.querySelector(".resume");
    expect(root).toBeTruthy();
    await user.unhover(first);
    await waitFor(() => expect(pageName()).toContain("Maya"));
    // From the keyboard too.
    screen.getByRole("button", { name: /job in tech/ }).focus();
    await waitFor(() => expect(pageName()).toContain("Daniel"));
    screen.getByRole("button", { name: /job in tech/ }).blur();
    await waitFor(() => expect(pageName()).toContain("Maya"));
    // Hovering saved nothing.
    expect(localStorage.length).toBe(0);
  });

  it("sets the audience, goes to About you, and keeps the choice", async () => {
    const user = userEvent.setup();
    mount({ initial: { view: "start" } });
    await ready();
    await user.click(screen.getByRole("button", { name: /first job or internship/ }));
    await screen.findByRole("heading", { name: "First, who are you?" });
    expect(JSON.parse(localStorage.getItem("resume:v2")).mode).toBe("student");
    // The bar now has Projects, because students write them.
    const bar = screen.getByRole("navigation", { name: "Sections" });
    expect(within(bar).getAllByRole("button").map((b) => b.textContent)).toEqual(["Start", "About you", "Education", "Projects", "Skills", "Experience", "More"]);
  });

  it("shows only light or dark in the right bar, and the resume name and save line in the left one", async () => {
    mount({ initial: { view: "start" } });
    await ready();
    expect(screen.queryByRole("group", { name: "Page tools" })?.querySelectorAll("button")).toHaveLength(1);
    expect(screen.getByRole("button", { name: /Switch to (light|dark)/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Your resumes/ })).toBeInTheDocument();
    expect(document.querySelector(".saved")).toHaveTextContent("Saves on this device");
    expect(screen.queryByRole("button", { name: "Save as PDF" })).toBeNull();
  });

  it("can bring in an old resume", async () => {
    const user = userEvent.setup();
    mount({ initial: { view: "start" } });
    await ready();
    fireEvent.click(screen.getByRole("button", { name: /Bring in an old resume/ }));
    await screen.findByRole("heading", { name: "Bring in an old resume" });
    expect(user).toBeTruthy();
  });
});
