import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { LOOKS } from "../../looks";
import { clearThumbCache } from "../finish/LookThumb";
import { mount, sampleResume, seed } from "../testing";

// The screen is loaded on demand; loading it here keeps that time out of the first test.
beforeAll(() => import("./look.jsx"), 30000);
beforeEach(() => {
  localStorage.clear();
  clearThumbCache();
  window.history.replaceState(null, "", "/");
});
const saved = () => JSON.parse(localStorage.getItem("resume:v2"));
const open = async () => {
  seed({ ...sampleResume, theme: { template: "quiet" } });
  mount({ initial: { view: "look" } });
  await screen.findByRole("heading", { name: "Choose a look" });
};
const cards = () => within(screen.getByRole("radiogroup", { name: "Templates" })).getAllByRole("radio");

describe("Look", () => {
  it("shows the templates with the current one first and picks one", async () => {
    const user = userEvent.setup();
    await open();
    await user.selectOptions(screen.getByLabelText("Show"), "all");
    expect(cards()).toHaveLength(LOOKS.length);
    const second = cards()[1];
    await user.click(second);
    await waitFor(() => expect(saved().theme.template).toBe(LOOKS.find((l) => l.name === second.querySelector(".look-name").textContent).id));
    expect(second).toHaveAttribute("aria-checked", "true");
    expect(document.querySelector(".resume")).toBeInTheDocument();
  });

  it("keeps the colour and font the person chose when another template is picked", async () => {
    const user = userEvent.setup();
    await open();
    await user.selectOptions(screen.getByLabelText("Show"), "all");
    const dots = within(screen.getByRole("group", { name: "Colour" })).getAllByRole("button");
    await user.click(dots[3]);
    await user.click(within(screen.getByRole("radiogroup", { name: "Font" })).getAllByRole("radio")[1]);
    await waitFor(() => expect(saved().theme.fontFamily).not.toBe(sampleResume.theme?.fontFamily));
    const mine = { primary: saved().theme.primary, font: saved().theme.fontFamily };
    await user.click(cards()[1]);
    await waitFor(() => expect(saved().theme.template).not.toBe("quiet"));
    expect(saved().theme.primary).toBe(mine.primary);
    expect(saved().theme.fontFamily).toBe(mine.font);
    await user.click(screen.getByRole("button", { name: "Back to how it was" }));
    await waitFor(() => expect(saved().theme.template).toBe("quiet"));
  });

  it("filters, and says how many it shows", async () => {
    const user = userEvent.setup();
    await open();
    await user.selectOptions(screen.getByLabelText("Show"), "daring");
    expect(screen.getByText(/\d+ templates? shown/)).toBeInTheDocument();
    const names = cards().slice(1).map((c) => c.getAttribute("aria-checked"));
    expect(names.every((x) => x === "false")).toBe(true);
  });

  it("changes colour, font, spacing and paper, and takes it all back in one press", async () => {
    const user = userEvent.setup();
    await open();
    const before = JSON.stringify(saved().theme);
    const dots = within(screen.getByRole("group", { name: "Colour" })).getAllByRole("button");
    expect(dots).toHaveLength(6);
    await user.click(dots[3]);
    await user.click(within(screen.getByRole("radiogroup", { name: "Spacing" })).getByRole("radio", { name: "Roomy" }));
    await user.click(within(screen.getByRole("radiogroup", { name: "Paper" })).getByRole("radio", { name: "US Letter" }));
    await waitFor(() => expect(saved().theme.paper).toBe("letter"));
    expect(saved().theme.spacing).toBe("relaxed");
    await user.click(screen.getByRole("button", { name: "Back to how it was" }));
    await waitFor(() => expect(JSON.stringify(saved().theme)).toBe(before));
    expect(screen.queryByRole("button", { name: "Back to how it was" })).toBeNull();
  });

  it("takes a colour of their own and darkens one that is too pale to print", async () => {
    await open();
    fireEvent.change(screen.getByLabelText("Your own colour"), { target: { value: "#ffee88" } });
    await waitFor(() => expect(saved().theme.primary).not.toBe("#ffee88"));
    expect(screen.getByText(/a little darker/)).toBeInTheDocument();
  });

  it("sets the page language", async () => {
    const user = userEvent.setup();
    await open();
    await user.click(screen.getByText("More page options"));
    await user.selectOptions(screen.getByLabelText("Page language"), "ar");
    await waitFor(() => expect(saved().theme.language).toBe("ar"));
  });

  it("moves between templates with the arrow keys", async () => {
    const user = userEvent.setup();
    await open();
    await user.selectOptions(screen.getByLabelText("Show"), "all");
    cards()[0].focus();
    await user.keyboard("{ArrowRight}");
    expect(cards()[1]).toHaveFocus();
    expect(cards()[1]).toHaveAttribute("aria-checked", "true");
  });

  it("draws a picture of the person's own words", async () => {
    await open();
    await waitFor(() => expect(document.querySelector(".look-thumb .resume")).toBeInTheDocument());
    expect(document.querySelector(".look-thumb").textContent).toContain("Maya Okafor");
  });

  it("keeps the filters in one menu and the templates in their own scrolling box, with Colour, Font, Spacing and Paper after them", async () => {
    await open();
    expect(screen.getByLabelText("Show").tagName).toBe("SELECT");
    expect(screen.queryByRole("radiogroup", { name: "Show templates that are" })).toBeNull();
    const box = document.querySelector(".look-box");
    expect(box).toContainElement(screen.getByRole("radiogroup", { name: "Templates" }));
    for (const name of ["Colour", "Font", "Spacing", "Paper"]) {
      const group = name === "Colour" ? screen.getByRole("group", { name }) : screen.getByRole("radiogroup", { name });
      expect(box.compareDocumentPosition(group) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
    // Short font names fit one line.
    for (const radio of within(screen.getByRole("radiogroup", { name: "Font" })).getAllByRole("radio")) expect(radio.textContent.length).toBeLessThan(14);
  });

  it("says how many templates the menu's choice shows", async () => {
    const user = userEvent.setup();
    await open();
    await user.selectOptions(screen.getByLabelText("Show"), "all");
    expect(screen.getByText(`${LOOKS.length} templates shown`)).toBeInTheDocument();
  });
});
