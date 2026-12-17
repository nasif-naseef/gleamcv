import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mount, sampleResume, seed } from "../testing";

const printed = vi.fn(async () => {});
vi.mock("react-to-print", () => ({ useReactToPrint: () => printed }));

beforeEach(() => {
  localStorage.clear();
  printed.mockClear();
  window.history.replaceState(null, "", "/");
});

const panelHeading = () => document.querySelector("[data-panel-heading]");
const open = async (resume = sampleResume) => {
  seed(resume);
  mount({ initial: { view: "check" } });
  await screen.findByText(/.+/, { selector: "[data-panel-heading]" });
};

describe("Check", () => {
  it("lists real faults first with a Fix button, then questions, then what is fine", async () => {
    await open({ ...sampleResume, info: { ...sampleResume.info, linkedin: "linkedin.com" }, experience: [{ postname: "Analyst", company: "Northbank", from: "", to: "", expdesc: "Responsible for the reports." }] });
    expect(panelHeading().textContent).toMatch(/things? to fix first/);
    const faults = within(screen.getByRole("list", { name: "Things to fix" }));
    expect(faults.getAllByRole("listitem")).toHaveLength(2);
    expect(faults.getByText("One job has no dates")).toBeInTheDocument();
    const hints = within(screen.getByRole("list", { name: "Questions about your wording" }));
    expect(hints.getByText(/Responsible for the reports/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Good to go" })).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/score|%/i);
  });

  it("is ready to save when nothing is wrong, and saving prints then offers what next", async () => {
    const user = userEvent.setup();
    await open();
    expect(panelHeading().textContent).toMatch(/Ready to save/);
    await user.click(within(document.querySelector(".panel-foot")).getByRole("button", { name: "Save as PDF" }));
    await waitFor(() => expect(printed).toHaveBeenCalled());
    expect(await screen.findByText("Nice. What next?")).toBeInTheDocument();
  });

  it("never blocks saving, even with faults", async () => {
    const user = userEvent.setup();
    await open({ ...sampleResume, info: { ...sampleResume.info, name: "Maya", email: "bad" } });
    expect(within(document.querySelector(".panel-foot")).getByRole("button", { name: "Save as PDF" })).toBeEnabled();
    await user.click(within(document.querySelector(".panel-foot")).getByRole("button", { name: "Save as PDF" }));
    await waitFor(() => expect(printed).toHaveBeenCalled());
  });

  it("remembers a hint put away for this resume, and brings them back on request", async () => {
    const user = userEvent.setup();
    const resume = { ...sampleResume, experience: [{ postname: "Analyst", company: "Northbank", from: "2019", to: "2020", expdesc: "Responsible for the reports." }] };
    await open(resume);
    await user.click(screen.getByRole("button", { name: "Not now" }));
    expect(screen.queryByRole("list", { name: "Questions about your wording" })).toBeNull();
    expect(JSON.parse(localStorage.getItem("shortlist:check:dismissed:main"))).toHaveLength(1);
    await user.click(screen.getByRole("button", { name: "Show the 1 you put away" }));
    expect(screen.getByRole("list", { name: "Questions about your wording" })).toBeInTheDocument();
  });

  it("Show on a hint about the summary opens About you and puts the cursor in the summary", async () => {
    const user = userEvent.setup();
    await open({ ...sampleResume, info: { ...sampleResume.info, userdesc: "I am a product manager who ships calm software." } });
    const hints = within(screen.getByRole("list", { name: "Questions about your wording" }));
    await user.click(hints.getByRole("button", { name: /^Show: / }));
    await waitFor(() => expect(panelHeading().textContent).toMatch(/who are you/i));
    await waitFor(() => expect(screen.getByLabelText("Summary")).toHaveFocus());
  });

  it("Fix opens the section", async () => {
    const user = userEvent.setup();
    await open({ ...sampleResume, info: { ...sampleResume.info, email: "bad" } });
    await user.click(screen.getByRole("button", { name: /Fix: Your email address looks wrong/ }));
    await waitFor(() => expect(panelHeading().textContent).toMatch(/who are you/i));
  });
});

describe("Saved", () => {
  it("offers the letter, the job list, a backup with its date, and a link", async () => {
    seed();
    mount({ initial: { view: "saved" } });
    await screen.findByText("Nice. What next?");
    for (const name of [/cover letter/i, /where you apply/i, /Save a backup/, /link to share/i]) expect(within(screen.getByRole("main")).getByRole("button", { name })).toBeInTheDocument();
    expect(screen.getByText(/Last backup: never/)).toBeInTheDocument();
    await act(async () => {});
  });

  it("has no Good to go list for an empty page, and Save as PDF explains instead of printing a blank sheet", async () => {
    const user = userEvent.setup();
    mount({ initial: { view: "check" } });
    await screen.findByText(/.+/, { selector: "[data-panel-heading]" });
    expect(screen.getByText("Your page is empty")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Good to go" })).toBeNull();
    expect(screen.queryByText(/can be read as text/)).toBeNull();
    // Nothing to fix, no page count and no print advice for a page that will not print.
    expect(screen.queryByRole("list", { name: "Things to fix" })).toBeNull();
    expect(screen.queryByText(/is missing|no way to contact/i)).toBeNull();
    expect(screen.queryByText(/Fits one page/)).toBeNull();
    expect(screen.queryByText(/Headers and footers/)).toBeNull();
    const save = within(screen.getByRole("main")).getByRole("button", { name: "Save as PDF" });
    expect(save).toBeEnabled();
    await user.click(save);
    expect(printed).not.toHaveBeenCalled();
    expect(await screen.findByText(/nothing on your page yet/i)).toBeInTheDocument();
    expect(screen.getByText("Add something before you save")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 }).textContent).not.toMatch(/Ready to save/);
  });

  it("does not print a blank sheet from the Saved screen either", async () => {
    const user = userEvent.setup();
    mount({ initial: { view: "saved" } });
    await user.click(await screen.findByRole("button", { name: "Save the PDF again" }));
    expect(printed).not.toHaveBeenCalled();
    expect(await screen.findByText(/nothing on your page yet/i)).toBeInTheDocument();
  });
});
