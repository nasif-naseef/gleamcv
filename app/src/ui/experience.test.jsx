import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mount, seed } from "./testing";

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});
afterEach(() => vi.restoreAllMocks());

const saved = () => JSON.parse(localStorage.getItem("resume:v2"));
const preview = () => within(document.querySelector(".resume"));
const rows = () => [...document.querySelectorAll("[data-entry]")];
// The open job shows its form (the name is its Job title); the others are rows.
const rowNames = () => rows().map((r) => r.querySelector('[data-field="postname"]')?.value ?? r.querySelector("button").textContent);
const openRow = async (user, name) => user.click(screen.getByRole("button", { name: new RegExp(name) }));
const ready = () => screen.findByRole("heading", { name: /made a difference/i });

describe("Experience", () => {
  it("lists the jobs with the latest open, and edits show in the page and are saved", async () => {
    seed();
    const user = userEvent.setup();
    mount();
    await ready();
    expect(rowNames()).toHaveLength(3);
    const title = screen.getByLabelText("Job title");
    expect(title).toHaveValue("Senior Product Manager");
    await user.clear(title);
    await user.type(title, "Head of Product");
    expect(preview().getByText("Head of Product")).toBeInTheDocument();
    await waitFor(() => expect(saved().experience[0].postname).toBe("Head of Product"));
  });

  it("adds a job, opens it and puts focus in its first field", async () => {
    seed();
    const user = userEvent.setup();
    mount();
    await ready();
    await user.click(screen.getByRole("button", { name: "Add another job" }));
    await waitFor(() => expect(rows()).toHaveLength(4));
    expect(rows()[3]).toHaveAttribute("data-open");
    expect(screen.getByLabelText("Job title")).toHaveFocus();
    await user.type(screen.getByLabelText("Company"), "Acme");
    expect(saved().experience[3].company).toBe("Acme");
  });

  it("opens another job and shows only that job's fields", async () => {
    seed();
    const user = userEvent.setup();
    mount();
    await ready();
    await openRow(user, "Product Manager, Tillpoint");
    expect(screen.getByLabelText("Company")).toHaveValue("Tillpoint");
    expect(screen.getAllByLabelText("Company")).toHaveLength(1);
  });

  it("removes a job and brings it back with Undo", async () => {
    seed();
    const user = userEvent.setup();
    mount();
    await ready();
    await openRow(user, "Business Analyst");
    await user.click(screen.getByRole("button", { name: "Remove this job" }));
    await waitFor(() => expect(rows()).toHaveLength(2));
    expect(screen.getByRole("button", { name: /undo/i })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /undo/i }));
    await waitFor(() => expect(rows()).toHaveLength(3));
    expect(rowNames().join()).toMatch(/Business Analyst/);
    expect(saved().experience).toHaveLength(3);
  });

  it("undoes a removal with Ctrl+Z outside a text field, but not inside one", async () => {
    seed();
    const user = userEvent.setup();
    mount();
    await ready();
    await openRow(user, "Business Analyst");
    await user.click(screen.getByRole("button", { name: "Remove this job" }));
    await waitFor(() => expect(rows()).toHaveLength(2));
    // Inside a field, Ctrl+Z belongs to the field.
    const field = screen.getByLabelText("Job title");
    field.focus();
    fireEvent.keyDown(field, { key: "z", ctrlKey: true });
    expect(rows()).toHaveLength(2);
    // Anywhere else it undoes.
    document.activeElement.blur();
    fireEvent.keyDown(document.body, { key: "z", ctrlKey: true });
    await waitFor(() => expect(rows()).toHaveLength(3));
    // Cmd+Z too, and nothing happens when there is nothing to undo.
    fireEvent.keyDown(document.body, { key: "z", metaKey: true });
    expect(rows()).toHaveLength(3);
  });

  it("keeps the last job's removal undoable too", async () => {
    seed({ ...JSON.parse(localStorage.getItem("resume:v2") ?? "{}"), mode: "professional", info: { name: "A" }, experience: [{ postname: "Only", company: "One", from: "", to: "", expdesc: "" }] });
    const user = userEvent.setup();
    mount();
    await ready();
    await user.click(screen.getByRole("button", { name: "Remove this job" }));
    await user.click(await screen.findByRole("button", { name: /undo/i }));
    await waitFor(() => expect(rowNames().join()).toMatch(/Only/));
  });

  it("moves a job up or down and keeps focus on the same button", async () => {
    seed();
    const user = userEvent.setup();
    mount();
    await ready();
    await user.click(screen.getByRole("button", { name: "Move down" }));
    await waitFor(() => expect(rowNames()[1]).toMatch(/Senior Product Manager/));
    expect(saved().experience.map((e) => e.company)).toEqual(["Tillpoint", "Ledgerline", "Northbank"]);
    expect(screen.getByRole("button", { name: "Move down" })).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Move down" }));
    await waitFor(() => expect(saved().experience.map((e) => e.company)).toEqual(["Tillpoint", "Northbank", "Ledgerline"]));
    // Last job: no further down.
    expect(screen.getByRole("button", { name: "Move down" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Move up" })).toBeEnabled();
  });

  it("turns 'I still work here' into Present, and back to an empty end date", async () => {
    seed();
    const user = userEvent.setup();
    mount();
    await ready();
    await openRow(user, "Product Manager, Tillpoint");
    const ended = screen.getByLabelText("Ended");
    expect(ended).toHaveValue("Mar 2022");
    const toggle = screen.getByRole("switch", { name: "I still work here" });
    await user.click(toggle);
    expect(screen.getByLabelText("Ended")).toHaveValue("Present");
    expect(screen.getByLabelText("Ended")).toBeEnabled();
    expect(saved().experience[1].to).toBe("Present");
    expect(preview().getAllByText(/Present/).length).toBeGreaterThan(1);
    await user.click(toggle);
    expect(screen.getByLabelText("Ended")).toHaveValue("");
    expect(saved().experience[1].to).toBe("");
  });

  it("opening another job from the keyboard moves focus to that job's first field", async () => {
    seed();
    const user = userEvent.setup();
    mount();
    await ready();
    screen.getByRole("button", { name: /Product Manager, Tillpoint/ }).focus();
    await user.keyboard("{Enter}");
    await waitFor(() => expect(screen.getByLabelText("Job title")).toHaveValue("Product Manager"));
    expect(screen.getByLabelText("Job title")).toHaveFocus();
    expect(screen.getAllByRole("button", { name: /Senior Product Manager, Ledgerline/ })).toHaveLength(1); // the first job is a row again
  });

  it("keeps focus in the Ended field while the word Present is typed, and the switch follows", async () => {
    seed();
    const user = userEvent.setup();
    mount();
    await ready();
    await openRow(user, "Product Manager, Tillpoint");
    const ended = screen.getByLabelText("Ended");
    await user.clear(ended);
    await user.type(ended, "Present");
    expect(ended).toHaveFocus();
    expect(ended).toBeEnabled();
    expect(screen.getByRole("switch", { name: "I still work here" })).toBeChecked();
    expect(saved().experience[1].to).toBe("Present");
    await user.type(ended, "ly"); // carrying on turns the switch off again
    expect(ended).toHaveFocus();
    expect(screen.getByRole("switch", { name: "I still work here" })).not.toBeChecked();
  });

  it("recognises a typed Present as still working here", async () => {
    seed();
    mount();
    await ready();
    expect(screen.getByRole("switch", { name: "I still work here" })).toBeChecked();
  });

  it("adds an earlier role at the same company and removes it again", async () => {
    seed();
    const user = userEvent.setup();
    mount();
    await ready();
    await user.click(screen.getByRole("button", { name: "Add an earlier role at this company" }));
    const group = await screen.findByRole("group", { name: /Earlier role 1 at this company/ });
    expect(within(group).getByLabelText("Job title")).toHaveFocus();
    await user.type(within(group).getByLabelText("Job title"), "Associate PM");
    await waitFor(() => expect(saved().experience[0].roles[0].postname).toBe("Associate PM"));
    await user.click(screen.getByRole("button", { name: "Remove earlier role 1" }));
    await waitFor(() => expect(screen.queryByRole("group", { name: /Earlier role/ })).toBeNull());
    expect(saved().experience[0].roles ?? []).toHaveLength(0);
  });

  it("formats with Ctrl+B, Ctrl+I and Ctrl+K in the points", async () => {
    seed();
    mount();
    await ready();
    const area = screen.getByLabelText(/What changed because of you/);
    area.focus();
    area.setSelectionRange(0, 3); // "Own"
    fireEvent.keyDown(area, { key: "b", ctrlKey: true });
    expect(area).toHaveValue("**Own** invoicing.\nCut failed payments.");
    area.setSelectionRange(area.value.indexOf("invoicing"), area.value.indexOf("invoicing") + 9);
    fireEvent.keyDown(area, { key: "i", ctrlKey: true });
    expect(area.value).toContain("*invoicing*");
    // The page shows bold, not asterisks.
    expect(preview().getByText("Own").tagName).toBe("STRONG");
  });

  it("links the selected words with Cmd+K", async () => {
    seed();
    mount();
    await ready();
    const area = screen.getByLabelText(/What changed because of you/);
    area.focus();
    area.setSelectionRange(0, 3);
    fireEvent.keyDown(area, { key: "k", metaKey: true });
    // The address is left for the person to finish typing.
    expect(area.value.startsWith("[Own](https://) invoicing")).toBe(true);
  });

  it("copies a prompt for the person's AI, or shows it to copy by hand", async () => {
    seed();
    const user = userEvent.setup();
    mount();
    await ready();
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: vi.fn().mockRejectedValue(new Error("no")) } });
    await user.click(screen.getByRole("button", { name: "Ask your AI about this" }));
    const box = await screen.findByLabelText("The message for your AI");
    expect(box.value).toMatch(/Senior Product Manager/);
    await act(async () => {});
  });
});
