import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { mount, sampleResume, seed } from "./testing";

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});
const css = readFileSync(join(process.cwd(), "app/src/ui/shell.css"), "utf8");
const rule = (selector) => css.match(new RegExp(`(?:^|\\n)${selector.replaceAll(".", "\\.")} \\{([^}]*)\\}`))?.[1] ?? "";

describe("the top-left bar", () => {
  it("says where the resume is kept from the first moment, without claiming a save that has not happened", async () => {
    const user = userEvent.setup();
    mount({ initial: { view: "write/about" } });
    await waitFor(() => expect(document.querySelector("[data-panel-heading]")).not.toBeNull());
    const status = document.querySelector(".saved");
    expect(status).toHaveTextContent("Saves on this device");
    expect(status.querySelector(".saved-check")).toBeNull();
    await user.type(screen.getByLabelText("Your name"), "Sam");
    expect(status).toHaveTextContent("Saved on this device");
    expect(status.querySelector(".saved-check")).not.toBeNull();
  });

  it("keeps the name's whole text for screen readers and cuts it with an ellipsis on screen, with the status on one line", async () => {
    const long = "A very long resume name for a very particular job application in another city";
    seed({ ...sampleResume, info: { ...sampleResume.info, name: long } });
    mount({ initial: { view: "write/about" } });
    await waitFor(() => expect(document.querySelector("[data-panel-heading]")).not.toBeNull());
    expect(screen.getByRole("button", { name: `${long}. Your resumes` })).toBeInTheDocument();
    expect(rule(".who span")).toMatch(/text-overflow:\s*ellipsis/);
    expect(rule(".who span")).toMatch(/white-space:\s*nowrap/);
    expect(rule(".who")).toMatch(/min-width:\s*3/);
    expect(rule(".saved")).toMatch(/white-space:\s*nowrap/);
    expect(rule(".saved")).toMatch(/flex:\s*none/);
  });

  it("lets the name set its own direction, so a long right-to-left name is cut at its end, not its start", async () => {
    const arabic = "محمد عبد الرحمن الشمري - مدير منتج في مجال المدفوعات";
    seed({ ...sampleResume, info: { ...sampleResume.info, name: arabic } });
    mount({ initial: { view: "write/about" } });
    await waitFor(() => expect(document.querySelector("[data-panel-heading]")).not.toBeNull());
    expect(document.querySelector(".who span")).toHaveAttribute("dir", "auto");
  });

  it("opens Your changes from the save status, which keeps saying how saving is going", async () => {
    const user = userEvent.setup();
    seed();
    mount({ initial: { view: "write/about" } });
    await waitFor(() => expect(document.querySelector("[data-panel-heading]")).not.toBeNull());
    // Named by the line that shows (jsdom loads no styles, so both the long and the phone's short one) and "Your changes".
    const open = screen.getByRole("button", { name: /^Saved on this device.*\. Your changes$/ });
    expect(open).toHaveAttribute("aria-pressed", "false");
    expect(open).toHaveAttribute("title", "Your changes");
    // A history icon shows what it opens, and stays out of its name.
    expect(open.querySelector(".history-icon")).toHaveAttribute("aria-hidden", "true");
    // The line is said in a status of its own (a button's text is not announced when it changes).
    expect(screen.getAllByRole("status").some((s) => s.textContent === "Saved on this device")).toBe(true);
    await user.click(open);
    await waitFor(() => expect(screen.getByRole("heading", { level: 1, name: "Your changes" })).toHaveFocus());
    expect(open).toHaveAttribute("aria-pressed", "true");
    // Pressed again, it goes back to writing.
    await user.click(open);
    expect(await screen.findByRole("heading", { level: 1, name: /who are you/i })).toBeInTheDocument();
  });

  it("shows changes to review in the same place, instead of the save status", async () => {
    seed();
    localStorage.setItem("shortlist:review:main", JSON.stringify({ before: { ...sampleResume, info: { ...sampleResume.info, name: "Maya Old" } }, kept: [] }));
    mount({ initial: { view: "write/about" } });
    expect(await screen.findByRole("button", { name: "1 change to review" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Your changes$/ })).toBeNull();
  });

  it("shows a full device on one line too", async () => {
    seed();
    mount({ blocked: true, initial: { view: "write/about" } });
    await waitFor(() => expect(document.querySelector("[data-panel-heading]")).not.toBeNull());
    expect(document.querySelector(".saved")).toHaveTextContent("Not kept: storage is blocked");
    expect(document.querySelector(".saved-short")).toHaveTextContent("Not saved");
  });

  it("draws the Look swatch with a ring that shows on the dark bar", () => {
    expect(rule(".swatch")).toMatch(/light-dark\(.*rgb\(255 255 255/);
  });
});
