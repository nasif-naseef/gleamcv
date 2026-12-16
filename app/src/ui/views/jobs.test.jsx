import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mount, seed } from "../testing";

const heading = () => document.querySelector("[data-panel-heading]").textContent;
let saved;
beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  saved = [];
  URL.createObjectURL = vi.fn((b) => (saved.push(b), "blob:x"));
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function () {
    saved.push(this.download);
  });
});

describe("Where have you sent it", () => {
  it("asks only for company and role, then opens the application", async () => {
    const user = userEvent.setup();
    seed();
    mount({ initial: { view: "jobs" } });
    await waitFor(() => expect(heading()).toBe("Where have you sent it?"));
    await user.click(screen.getByRole("button", { name: "Add a job" }));
    await user.type(screen.getByLabelText("Company"), "Ledgerworks");
    await user.type(screen.getByLabelText("Role"), "Senior PM");
    await user.click(screen.getByRole("button", { name: "Add" }));
    await waitFor(() => expect(heading()).toBe("Senior PM, Ledgerworks"));
    expect(JSON.parse(localStorage.getItem("jobs:v1"))[0].company).toBe("Ledgerworks");
  });

  it("lists by what to do next and makes a calendar file for an interview", async () => {
    const user = userEvent.setup();
    seed();
    const job = (id, company, extra) => ({ id, company, role: "PM", status: "applied", ...extra });
    localStorage.setItem("jobs:v1", JSON.stringify([job("a", "Later", { followUp: "2099-12-30" }), job("b", "Sooner", { followUp: "2099-01-09", interviews: [{ id: "i", when: "2099-01-05T10:30", kind: "video", notes: "" }] })]));
    mount({ initial: { view: "jobs" } });
    const rows = await screen.findAllByRole("button", { name: /^PM, / });
    expect(rows[0].textContent).toMatch(/Sooner/);
    expect(rows[0].textContent).toMatch(/Interview/);
    await user.click(rows[0]);
    await user.click(await screen.findByRole("button", { name: "Add to calendar" }));
    expect(saved).toContain("sooner-pm.ics");
  });

  it("shows the note about other scripts for an ad in another script", async () => {
    seed();
    localStorage.setItem("jobs:v1", JSON.stringify([{ id: "a", company: "X", role: "Y", status: "applied", ad: "我们需要一名产品经理，熟悉数据分析和用户研究，会使用 SQL。".repeat(3) }]));
    mount({ initial: { view: "jobs", params: { id: "a" } } });
    expect(await screen.findByText(/not in Latin letters/)).toBeTruthy();
  });
});
