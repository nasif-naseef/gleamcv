import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetLiveProbe } from "../../resume/live";
import { mount, sampleResume, seed } from "../testing";

// Erase everything in this browser, and deleting a resume while a live session is open.
const ID = "a".repeat(43);
let requests;
let blobs;

class FakeSocket {
  constructor() {
    this.listeners = {};
    this.readyState = 0;
    FakeSocket.last = this;
  }
  addEventListener(type, fn) {
    (this.listeners[type] ??= []).push(fn);
  }
  open() {
    this.readyState = 1;
    for (const fn of this.listeners.open ?? []) fn({});
  }
  send() {}
  close() {
    this.readyState = 3;
  }
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState(null, "", "/");
  resetLiveProbe();
  requests = [];
  blobs = [];
  URL.createObjectURL = vi.fn((b) => (blobs.push(b), "blob:x"));
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  vi.stubGlobal("WebSocket", FakeSocket);
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url, init = {}) => {
      const method = init.method || "GET";
      requests.push({ url: String(url), method });
      if (method === "GET") return Response.json({ live: true, idleMinutes: 30, maxHours: 12 });
      if (method === "POST") return Response.json({ id: ID, mcp: `https://gleam.example/mcp/s/${ID}`, idleMinutes: 30, maxHours: 12 });
      return Response.json({ ok: true });
    })
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const button = (name) => screen.getByRole("button", { name });
const seedTwo = () => {
  seed();
  localStorage.setItem("resumes:index", JSON.stringify({ active: "main", items: [{ id: "main", name: "" }, { id: "b", name: "Second" }] }));
  localStorage.setItem("resume:v2:b", JSON.stringify({ ...sampleResume, info: { ...sampleResume.info, name: "Other Person" } }));
  localStorage.setItem("jobs:v1", JSON.stringify([]));
  localStorage.setItem("shortlist:check:dismissed:main", '["x"]');
};

describe("Erase everything in this browser", () => {
  it("names what goes, and erases nothing until it is confirmed", async () => {
    seedTwo();
    const user = userEvent.setup();
    mount({ initial: { view: "resumes" } });
    await user.click(await screen.findByRole("button", { name: "Erase everything in this browser" }));
    const dialog = screen.getByRole("alertdialog");
    expect(dialog).toHaveTextContent(/2 resumes/);
    expect(dialog).toHaveTextContent(/applications/i);
    expect(dialog).toHaveTextContent(/cannot be undone/i);
    expect(localStorage.getItem("resume:v2:b")).not.toBeNull();
    await user.click(within(dialog).getByRole("button", { name: "Keep everything" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(localStorage.getItem("resume:v2:b")).not.toBeNull();
  });

  it("closes only the confirm on Escape, keeps the screen and puts focus back on the Erase button", async () => {
    seedTwo();
    const user = userEvent.setup();
    mount({ initial: { view: "resumes" } });
    const erase = await screen.findByRole("button", { name: "Erase everything in this browser" });
    await user.click(erase);
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(document.querySelector("[data-panel-heading]").textContent).toBe("Your resumes");
    expect(document.activeElement).toBe(erase);
    expect(localStorage.getItem("resume:v2:b")).not.toBeNull();
  });

  it("offers a backup file of every resume first, then erases on confirm", async () => {
    seedTwo();
    const user = userEvent.setup();
    mount({ initial: { view: "resumes" } });
    await user.click(await screen.findByRole("button", { name: "Erase everything in this browser" }));
    const dialog = screen.getByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: /Save a backup file of each resume/ }));
    expect(blobs).toHaveLength(2);
    expect(JSON.parse(await blobs[1].text()).resume.info.name).toBe("Other Person");
    await user.click(within(dialog).getByRole("button", { name: "Erase everything" }));
    await waitFor(() => expect(localStorage.getItem("resume:v2:b")).toBeNull());
    expect(["resume:v2", "resumes:index", "jobs:v1", "shortlist:check:dismissed:main"].filter((k) => localStorage.getItem(k) !== null)).toEqual([]);
  });

  it("stops a running live session first", async () => {
    seed();
    const user = userEvent.setup();
    mount({ initial: { view: "connect" } });
    await user.click(await screen.findByRole("button", { name: "Start a session" }));
    await vi.waitFor(() => expect(FakeSocket.last).toBeTruthy());
    act(() => FakeSocket.last.open());
    await user.click(await screen.findByRole("button", { name: /Your resumes/ }));
    await user.click(await screen.findByRole("button", { name: "Erase everything in this browser" }));
    const dialog = screen.getByRole("alertdialog");
    expect(dialog).toHaveTextContent(/live session/i);
    await user.click(within(dialog).getByRole("button", { name: "Erase everything" }));
    await waitFor(() => expect(requests.some((r) => r.method === "DELETE" && r.url.endsWith(ID))).toBe(true));
  });
});

describe("Deleting a resume with a live session open", () => {
  it("says the session goes too, and ends it", async () => {
    seed();
    const user = userEvent.setup();
    mount({ initial: { view: "connect" } });
    await user.click(await screen.findByRole("button", { name: "Start a session" }));
    await vi.waitFor(() => expect(FakeSocket.last).toBeTruthy());
    act(() => FakeSocket.last.open());
    await user.click(await screen.findByRole("button", { name: /Your resumes/ }));
    await user.click(await screen.findByRole("button", { name: "Delete this resume" }));
    const dialog = screen.getByRole("alertdialog");
    expect(dialog).toHaveTextContent(/live session/i);
    expect(requests.some((r) => r.method === "DELETE")).toBe(false);
    await user.click(within(dialog).getByRole("button", { name: "Delete and stop the session" }));
    await waitFor(() => expect(requests.some((r) => r.method === "DELETE")).toBe(true));
  });

  it("deletes nothing when the session cannot be stopped, and goes on at the second try", async () => {
    seedTwo();
    const user = userEvent.setup();
    mount({ initial: { view: "connect" } });
    await user.click(await screen.findByRole("button", { name: "Start a session" }));
    await vi.waitFor(() => expect(FakeSocket.last).toBeTruthy());
    act(() => FakeSocket.last.open());
    const answer = fetch.getMockImplementation();
    fetch.mockImplementation(async (url, init = {}) => {
      if (init.method === "DELETE") throw new TypeError("Failed to fetch");
      return answer(url, init);
    });
    const items = () => JSON.parse(localStorage.getItem("resumes:index")).items;
    const remove = async () => {
      await user.click(await screen.findByRole("button", { name: "Delete this resume" }));
      await user.click(screen.getByRole("button", { name: "Delete and stop the session" }));
    };
    await user.click(await screen.findByRole("button", { name: /Your resumes/ }));
    await remove();
    expect(await screen.findByText(/could not be stopped, so nothing was deleted/)).toBeInTheDocument();
    expect(items()).toHaveLength(2);
    await remove();
    await waitFor(() => expect(items()).toHaveLength(1));
  }, 15000);

  it("deletes at once, with an undo, when no session is open", async () => {
    seedTwo();
    const user = userEvent.setup();
    mount({ initial: { view: "resumes" } });
    await user.click(await screen.findByRole("button", { name: "Delete this resume" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(JSON.parse(localStorage.getItem("resumes:index")).items).toHaveLength(1);
  });
});
