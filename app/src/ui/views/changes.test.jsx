import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { mount, sampleResume, seed } from "../testing";

// Your changes: the person's own edits, each with Undo, whether or not an AI change is waiting.
beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const stored = () => JSON.parse(localStorage.getItem("resume:v2"));
const typeName = async (user, text) => {
  await user.type(await screen.findByLabelText("Your name"), text);
  await waitFor(() => expect(localStorage.getItem("shortlist:log:main")).toContain(stored().info.name));
};

describe("Your changes", () => {
  it("says plainly when there are no changes yet", async () => {
    seed();
    mount({ initial: { view: "changes" } });
    expect(await screen.findByRole("heading", { level: 1, name: "Your changes" })).toBeInTheDocument();
    expect(await screen.findByText(/No changes yet/)).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Your changes" })).toBeNull();
    expect(screen.queryByText(/to review/)).toBeNull();
  });

  it("opens from the bar with no AI change waiting, lists the person's change, and Undo takes it back", async () => {
    const user = userEvent.setup();
    seed();
    mount({ initial: { view: "write/about" } });
    await typeName(user, " Ruiz");
    expect(stored().info.name).toBe("Maya Okafor Ruiz");
    await user.click(screen.getByRole("button", { name: /\. Your changes$/ }));
    const heading = await screen.findByRole("heading", { level: 1, name: "Your changes" });
    await waitFor(() => expect(heading).toHaveFocus());
    const list = await screen.findByRole("list", { name: "Your changes" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(1);
    expect(within(list).getByText("Was: Maya Okafor")).toBeInTheDocument();
    await user.click(within(list).getByRole("button", { name: "Undo your change: About you › name changed" }));
    await waitFor(() => expect(stored().info.name).toBe("Maya Okafor"));
    // The list is empty again, and focus is not lost.
    expect(await screen.findByText(/No changes yet/)).toBeInTheDocument();
    await waitFor(() => expect(document.activeElement).not.toBe(document.body));
  });

  it("keeps the list after a reload", async () => {
    const user = userEvent.setup();
    seed();
    const first = mount({ initial: { view: "write/about" } });
    await typeName(user, " Ruiz");
    first.unmount();
    mount({ initial: { view: "changes" } });
    const list = await screen.findByRole("list", { name: "Your changes" });
    expect(within(list).getByRole("button", { name: "Undo your change: About you › name changed" })).toBeInTheDocument();
  });

  it("says when an AI change is waiting, and opens the review from there", async () => {
    const user = userEvent.setup();
    seed();
    localStorage.setItem("shortlist:review:main", JSON.stringify({ before: { ...sampleResume, skills: ["SQL"] }, kept: [] }));
    mount({ initial: { view: "changes" } });
    expect(await screen.findByText("Your AI made 1 change that is waiting for you.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Review them" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Changes to review" })).toBeInTheDocument();
  });

  it("goes back to writing with its own button", async () => {
    const user = userEvent.setup();
    seed();
    mount({ initial: { view: "changes" } });
    await screen.findByRole("heading", { level: 1, name: "Your changes" });
    await user.click(screen.getByRole("button", { name: "Back to my resume" }));
    expect(await screen.findByRole("heading", { level: 1, name: /difference/i })).toBeInTheDocument();
  });
});
