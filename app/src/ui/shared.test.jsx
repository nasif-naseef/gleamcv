import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import App from "../App";
import { emptyResume, normalizeResume } from "../resume/model";
import { encodeShare } from "../resume/share";
import { loadIndex } from "../resume/library";

// The read-only page a share link opens, and the way in and out of it.
const printed = vi.fn(async () => {});
vi.mock("react-to-print", () => ({ useReactToPrint: () => printed }));

beforeEach(() => {
  localStorage.clear();
  printed.mockClear();
  window.history.replaceState(null, "", "/");
});
afterEach(() => vi.restoreAllMocks());

const shared = async () => {
  const r = emptyResume();
  r.info.name = "Grace Hopper";
  r.info.portfolio = "javascript:alert(1)";
  r.info.email = "grace@example.com";
  return encodeShare({ resume: r, name: "Navy" });
};

test("the browser's own Print prints a shared resume on its own paper", async () => {
  const r = emptyResume();
  r.info.name = "Grace Hopper";
  r.theme.paper = "letter";
  window.history.replaceState(null, "", `/#r=${await encodeShare({ resume: r, name: "Navy" })}`);
  render(<App />);
  await screen.findByRole("heading", { name: "Grace Hopper" });
  const rules = [...document.querySelectorAll(".shared-page style")].map((s) => s.textContent).join("");
  expect(rules).toContain("@page { size: letter; }");
});

test("a share link opens read-only, with no editor and nothing stored", async () => {
  window.history.replaceState(null, "", `/#r=${await shared()}`);
  render(<App />);
  expect(await screen.findByRole("heading", { name: "Grace Hopper" })).toBeInTheDocument();
  expect(screen.queryByLabelText("Name")).toBeNull(); // no editor fields
  expect(screen.getByRole("button", { name: /Save as PDF/ })).toBeInTheDocument();
  expect(document.querySelector('a[href^="javascript"]')).toBeNull();
  expect(localStorage.length).toBe(0);
});

test("Make a copy to edit imports it as a new resume, clears the link and opens the editor", async () => {
  localStorage.setItem("resume:v2", JSON.stringify({ ...emptyResume(), info: { ...emptyResume().info, name: "Mine" } }));
  window.history.replaceState(null, "", `/#r=${await shared()}`);
  const reload = vi.fn();
  render(<App reload={reload} />);
  fireEvent.click(await screen.findByRole("button", { name: /Make a copy to edit/ }));
  const index = loadIndex();
  expect(index.items).toHaveLength(2);
  expect(index.items[1].name).toBe("Navy");
  expect(index.active).toBe(index.items[1].id);
  expect(JSON.parse(localStorage.getItem("resume:v2")).info.name).toBe("Mine"); // untouched
  expect(window.location.hash).toBe("");
  // The shared page and the editor have their own styles, so leaving is a fresh load of the editor.
  expect(reload).toHaveBeenCalledTimes(1);
  document.body.replaceChildren();
  render(<App initial={{ view: "write" }} />);
  expect(await screen.findByRole("heading", { name: "Grace Hopper" })).toBeInTheDocument();
});

test("a damaged link says so plainly and offers the editor", async () => {
  window.history.replaceState(null, "", "/#r=1!!!");
  const reload = vi.fn();
  render(<App reload={reload} />);
  expect(await screen.findByText(/damaged/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Go to the editor" }));
  expect(window.location.hash).toBe("");
  expect(window.location.search).toBe("?start"); // nothing saved: the editor opens on its Start screen
  expect(reload).toHaveBeenCalledTimes(1);
});

test("a share link opened while the editor is showing swaps to the shared page", async () => {
  localStorage.setItem("resume:v2", JSON.stringify({ ...emptyResume(), info: { ...emptyResume().info, name: "Mine" } }));
  const reload = vi.fn();
  render(<App initial={{ view: "write" }} reload={reload} />);
  await screen.findByRole("heading", { name: /made a difference/i });
  window.history.replaceState(null, "", `/#r=${await shared()}`);
  fireEvent(window, new HashChangeEvent("hashchange"));
  expect(reload).toHaveBeenCalledTimes(1);
});

test("Save as PDF prints the shared resume, and Ctrl+P does the same", async () => {
  window.history.replaceState(null, "", `/#r=${await shared()}`);
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: /Save as PDF/ }));
  await waitFor(() => expect(printed).toHaveBeenCalledTimes(1));
  const event = new KeyboardEvent("keydown", { key: "p", ctrlKey: true, cancelable: true, bubbles: true });
  window.dispatchEvent(event);
  expect(event.defaultPrevented).toBe(true);
  await waitFor(() => expect(printed).toHaveBeenCalledTimes(2));
});

test("the shared page keeps the sender's page language", async () => {
  const r = normalizeResume({ info: { name: "Ingrid Berg" }, experience: [{ postname: "Ingenieurin", from: "2021", to: "Present" }], theme: { language: "de" } });
  window.history.replaceState(null, "", `/#r=${await encodeShare({ resume: r, name: "" })}`);
  render(<App />);
  await screen.findByRole("heading", { name: "Ingrid Berg" });
  expect(document.querySelector(".shared-page .resume")).toHaveAttribute("lang", "de");
  expect(screen.getByRole("heading", { name: "Berufserfahrung" })).toBeInTheDocument();
  expect(screen.getByText("2021 – heute")).toBeInTheDocument();
});
