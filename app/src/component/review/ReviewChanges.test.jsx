import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test } from "vitest";
import Homepage from "../Homepage";
import { consumeHandoff } from "../../resume/library";

beforeEach(() => localStorage.clear());
const nameInput = () => document.querySelector('input[autocomplete="name"]');

const file = (name, bullets) =>
  JSON.stringify({ format: "shortlist", version: 1, name: "", resume: { info: { name }, experience: [{ company: "Ledgerline", postname: "Engineer", expdesc: bullets }] } });

function openChanged() {
  consumeHandoff({ id: "h1", text: file("Ada Lovelace", "Built the ledger\nCut costs 35%"), before: file("Ada Byron", "Built the ledger\nCut costs 20%") });
  render(<Homepage />);
  return screen.getByRole("region", { name: /to review/i });
}

test("lists what the agent changed and marks the changed field", () => {
  const panel = openChanged();
  expect(within(panel).getByRole("heading", { name: "2 changes to review" })).toBeInTheDocument();
  expect(within(panel).getByText("About you › name changed")).toBeInTheDocument();
  expect(within(panel).getByText("Experience › Ledgerline › bullet 2 changed")).toBeInTheDocument();
  expect(nameInput().closest(".field")).toHaveClass("is-changed");
});

test("Undo puts back one field only, and the toast brings the change back", async () => {
  const user = userEvent.setup();
  const panel = openChanged();
  await user.click(within(panel).getByRole("button", { name: "Undo: About you › name changed" }));
  expect(nameInput()).toHaveValue("Ada Byron");
  expect(within(panel).queryByText("About you › name changed")).not.toBeInTheDocument();
  expect(within(panel).getByText("Experience › Ledgerline › bullet 2 changed")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Undo" }));
  expect(nameInput()).toHaveValue("Ada Lovelace");
});

test("Keep marks a change reviewed, and the list stays until all are done", async () => {
  const user = userEvent.setup();
  const panel = openChanged();
  await user.click(within(panel).getByRole("button", { name: "Keep: About you › name changed" }));
  expect(nameInput()).toHaveValue("Ada Lovelace");
  expect(within(panel).getByRole("heading", { name: "1 change to review" })).toBeInTheDocument();
});

test("Undo all restores the earlier version and ends the review", async () => {
  const user = userEvent.setup();
  const panel = openChanged();
  await user.click(within(panel).getByRole("button", { name: "Undo all" }));
  expect(nameInput()).toHaveValue("Ada Byron");
  expect(screen.queryByRole("region", { name: /to review/i })).not.toBeInTheDocument();
});

test("Keep all leaves the agent's version and closes the list", async () => {
  const user = userEvent.setup();
  const panel = openChanged();
  await user.click(within(panel).getByRole("button", { name: "Keep all" }));
  expect(nameInput()).toHaveValue("Ada Lovelace");
  expect(screen.queryByRole("region", { name: /to review/i })).not.toBeInTheDocument();
});

test("a hand-off without a previous version shows no review", () => {
  consumeHandoff({ id: "h2", text: file("Ada", "x") });
  render(<Homepage />);
  expect(screen.queryByRole("region", { name: /to review/i })).not.toBeInTheDocument();
});
