import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mount, sampleResume, seed } from "./testing";

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});
afterEach(() => vi.restoreAllMocks());

const ready = () => screen.findByRole("heading", { name: /made a difference/i });
const saved = () => JSON.parse(localStorage.getItem("resume:v2"));
// What the other tab did: it saved this, and the browser told this tab.
const otherTabSaves = (key, value) => {
  const text = typeof value === "string" ? value : JSON.stringify(value);
  localStorage.setItem(key, text);
  act(() => window.dispatchEvent(new StorageEvent("storage", { key, newValue: text, storageArea: localStorage })));
};
const theirs = { ...sampleResume, info: { ...sampleResume.info, name: "Their Copy" } };

describe("a newer copy saved by another tab", () => {
  it("stops saving, says so, and does not overwrite the newer copy when the person types", async () => {
    seed();
    const user = userEvent.setup();
    mount();
    await ready();
    otherTabSaves("resume:v2", theirs);
    const notice = await screen.findByRole("region", { name: "Notices" });
    expect(within(notice).getByText(/changed in another tab/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Load the newer one" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Keep mine" })).toBeInTheDocument();
    expect(document.querySelector(".saved")).toHaveTextContent(/Not saving/);
    await user.type(screen.getByLabelText("Company"), "X");
    expect(saved().info.name).toBe("Their Copy");
    expect(saved().experience[0].company).toBe("Ledgerline");
  });

  it("'Load the newer one' shows the other tab's copy and saving starts again", async () => {
    seed();
    const user = userEvent.setup();
    mount();
    await ready();
    otherTabSaves("resume:v2", { ...theirs, experience: [{ postname: "Theirs", company: "Other Co", from: "", to: "", expdesc: "" }] });
    await user.click(await screen.findByRole("button", { name: "Load the newer one" }));
    await waitFor(() => expect(screen.getByLabelText("Company")).toHaveValue("Other Co"));
    expect(screen.queryByRole("region", { name: "Notices" })).toBeNull();
    await user.type(screen.getByLabelText("Company"), "!");
    await waitFor(() => expect(saved().experience[0].company).toBe("Other Co!"));
  });

  it("'Keep mine' keeps this tab's copy, and the next edit writes it over the other", async () => {
    seed();
    const user = userEvent.setup();
    mount();
    await ready();
    otherTabSaves("resume:v2", theirs);
    await user.click(await screen.findByRole("button", { name: "Keep mine" }));
    expect(screen.queryByRole("region", { name: "Notices" })).toBeNull();
    await user.type(screen.getByLabelText("Company"), "!");
    await waitFor(() => expect(saved().experience[0].company).toBe("Ledgerline!"));
    expect(saved().info.name).toBe("Maya Okafor");
  });

  it("finds a newer copy on its own next save, before the browser tells it, and writes nothing over it", async () => {
    seed();
    const user = userEvent.setup();
    mount();
    await ready();
    localStorage.setItem("resume:v2", JSON.stringify(theirs)); // the other tab saved; no storage event yet
    await user.type(screen.getByLabelText("Company"), "XY");
    const notice = await screen.findByRole("region", { name: "Notices" });
    expect(within(notice).getByText(/changed in another tab/)).toBeInTheDocument();
    expect(saved().info.name).toBe("Their Copy");
    expect(saved().experience[0].company).toBe("Ledgerline");
    await user.click(screen.getByRole("button", { name: "Keep mine" }));
    await waitFor(() => expect(saved().info.name).toBe("Maya Okafor"));
    expect(saved().experience[0].company).toBe("LedgerlineXY");
  });

  it("guards the job list and the list of resumes the same way", async () => {
    seed();
    mount();
    await ready();
    otherTabSaves("jobs:v1", [{ id: "j1", company: "Acme" }]);
    expect(await screen.findByText(/job list was changed in another tab/)).toBeInTheDocument();
    otherTabSaves("resumes:index", { active: "main", items: [{ id: "main", name: "Maya" }] });
    expect(await screen.findByText(/list of resumes was changed in another tab/)).toBeInTheDocument();
  });

  it("ignores keys that are not its own", async () => {
    seed();
    mount();
    await ready();
    otherTabSaves("shortlist:theme", "dark");
    otherTabSaves("resume:v2:other", theirs);
    expect(screen.queryByRole("region", { name: "Notices" })).toBeNull();
  });
});

describe("storage that does not keep things", () => {
  it("blocked: the editor still works and the page says nothing is kept, with a backup button", async () => {
    mount({ blocked: true, initial: { view: "write" } });
    await ready();
    const notice = screen.getByRole("region", { name: "Notices" });
    expect(within(notice).getByText("Your browser is not keeping anything")).toBeInTheDocument();
    expect(within(notice).getByRole("button", { name: "Save a backup now" })).toBeInTheDocument();
    expect(document.querySelector(".saved")).toHaveTextContent(/Not kept/);
    await userEvent.setup().type(screen.getByLabelText("Job title"), "Tester");
    expect(screen.getByLabelText("Job title")).toHaveValue("Tester");
  });

  it("full: the resume stays on the page, the person is told and can save a backup", async () => {
    seed();
    const user = userEvent.setup();
    mount();
    await ready();
    const real = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function setItem(key, value) {
      if (key.startsWith("resume:v2")) throw new DOMException("full", "QuotaExceededError");
      return real.call(this, key, value);
    });
    await user.type(screen.getByLabelText("Company"), "!");
    expect(await screen.findByText("This device has no room left to save your work")).toBeInTheDocument();
    expect(screen.getByLabelText("Company")).toHaveValue("Ledgerline!");
    expect(document.querySelector(".saved")).toHaveTextContent(/device is full/);
  });
});
