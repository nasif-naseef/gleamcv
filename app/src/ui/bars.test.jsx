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
    expect(status.querySelector("svg")).toBeNull();
    await user.type(screen.getByLabelText("Your name"), "Sam");
    expect(status).toHaveTextContent("Saved on this device");
    expect(status.querySelector("svg")).not.toBeNull();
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
