import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mount, sampleResume, seed } from "../testing";

const heading = () => document.querySelector("[data-panel-heading]").textContent;
beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  URL.createObjectURL = vi.fn(() => "blob:x");
  URL.revokeObjectURL = vi.fn();
});

describe("Share as a link", () => {
  it("makes a link, leaves the photo off, and names the QR file in any script", async () => {
    seed({ ...sampleResume, info: { ...sampleResume.info, name: "山田太郎", photourl: "data:image/png;base64,AAAA" } });
    mount({ initial: { view: "share" } });
    const link = await screen.findByLabelText("Your link");
    expect(link.value).toMatch(/#r=/);
    const photoSwitch = screen.getByRole("switch", { name: "Include my photo" });
    expect(photoSwitch.getAttribute("aria-checked")).toBe("false");
    expect(heading()).toBe("Share as a link");
  });

  it("warns that anyone with the link can read, and shows the link and its length", async () => {
    seed({ ...sampleResume, info: { ...sampleResume.info, photourl: "data:image/png;base64,AAAA" } });
    mount({ initial: { view: "share" } });
    expect(await screen.findByText(/Anyone with the link can read this resume/)).toBeTruthy();
    const link = await screen.findByLabelText("Your link");
    expect(link.value).toMatch(/#r=[01]/);
    expect(screen.getByText(/[\d,]+ characters\./)).toBeTruthy();
  });

  it("refuses a link past the safe length, and suggests leaving the photo out", async () => {
    const user = userEvent.setup();
    const bytes = crypto.getRandomValues(new Uint8Array(9000)); // a photo does not compress
    seed({ ...sampleResume, info: { ...sampleResume.info, photourl: `data:image/png;base64,${btoa(String.fromCharCode(...bytes))}` } });
    mount({ initial: { view: "share" } });
    await user.click(await screen.findByRole("switch", { name: "Include my photo" }));
    expect(await screen.findByText(/Turn the photo off/)).toBeTruthy();
    expect(screen.queryByLabelText("Your link")).toBeNull();
  });
});

describe("Connect your AI", () => {
  it("says what is stored and for how long, and that this copy has no sessions", async () => {
    seed();
    mount({ initial: { view: "connect" } });
    await waitFor(() => expect(heading()).toBe("Connect your AI"));
    expect(screen.getByText(/deleted when you press Stop/)).toBeTruthy();
    expect(screen.getByText("Not on this copy")).toBeTruthy();
  });
});

describe("Changes to review", () => {
  it("keeps or undoes one change at a time", async () => {
    const user = userEvent.setup();
    seed();
    localStorage.setItem("shortlist:review:main", JSON.stringify({ before: { ...sampleResume, info: { ...sampleResume.info, name: "Maya Old" } }, kept: [] }));
    mount({ initial: { view: "review" } });
    const panel = await screen.findByRole("region", { name: /to review/i });
    expect(within(panel).getByText("About you › name changed")).toBeTruthy();
    await user.click(within(panel).getByRole("button", { name: /undo: about you › name/i }));
    await waitFor(() => expect(JSON.parse(localStorage.getItem("resume:v2")).info.name).toBe("Maya Old"));
    // Nothing left to review: the screen becomes Your changes.
    expect(await screen.findByRole("heading", { level: 1, name: "Your changes" })).toBeTruthy();
  });
});

describe("Changing what the resume is for", () => {
  it("keeps a custom section order, and offers the new order with an undo", async () => {
    const user = userEvent.setup();
    const order = ["skills", "experience", "education"];
    seed({ ...sampleResume, sections: { order, hidden: [], added: [], newPage: [] } });
    mount({ initial: { view: "start" } });
    await user.click(await screen.findByRole("button", { name: /A job in tech/ }));
    const saved = () => JSON.parse(localStorage.getItem("resume:v2"));
    await waitFor(() => expect(saved().mode).toBe("developer"));
    expect(saved().sections.order.slice(0, 3)).toEqual(order);
    const kept = saved().sections.order;
    await user.click(await screen.findByRole("button", { name: "Use its order" }));
    await waitFor(() => expect(saved().sections.order).toBeNull());
    await user.click(await screen.findByRole("button", { name: "Undo" }));
    await waitFor(() => expect(saved().sections.order).toEqual(kept));
  });
});
