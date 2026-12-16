import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import App from "../App";
import Homepage from "./Homepage";
import { emptyResume } from "../resume/model";
import { encodeShare } from "../resume/share";
import { loadIndex } from "../resume/library";

beforeEach(() => {
  localStorage.clear();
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
  expect(screen.getByRole("button", { name: /Print \/ PDF/ })).toBeInTheDocument();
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

test("the share dialog warns, shows the link and its length", async () => {
  localStorage.setItem("resume:v2", JSON.stringify({ ...emptyResume(), info: { ...emptyResume().info, name: "Jo", photourl: "data:image/png;base64,AAAA" } }));
  render(<Homepage />);
  await act(async () => fireEvent.click(screen.getByRole("button", { name: /Share by link/, hidden: true })));
  expect(screen.getByText(/Anyone with this link can read/, { exact: false })).toBeInTheDocument();
  const box = await waitFor(() => {
    const el = document.querySelector(".share-link");
    expect(el).not.toBeNull();
    return el;
  });
  expect(box.value).toMatch(/#r=[01]/);
  expect(screen.getByText(/characters\./)).toBeInTheDocument();
  expect(screen.getByLabelText(/Include the photo/)).not.toBeChecked();
});

test("past the safe length the dialog refuses and suggests leaving the photo out", async () => {
  const { default: ShareDialog } = await import("./ShareDialog");
  const r = emptyResume();
  r.info.name = "Long";
  const bytes = crypto.getRandomValues(new Uint8Array(9000)); // a photo doesn't compress
  r.info.photourl = "data:image/png;base64," + btoa(String.fromCharCode(...bytes));
  render(<ShareDialog resume={r} name="" onClose={() => {}} base="https://x.test/" />);
  fireEvent.click(screen.getByLabelText(/Include the photo/));
  expect(await screen.findByText(/without the photo/)).toBeInTheDocument();
  expect(document.querySelector(".share-link")).toBeNull();
});
