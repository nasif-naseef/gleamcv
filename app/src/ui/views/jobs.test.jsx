import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mount, sampleResume, seed } from "../testing";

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

describe("Jobs you are applying for", () => {
  it("asks only for company and role, then opens the application", async () => {
    const user = userEvent.setup();
    seed();
    mount({ initial: { view: "jobs" } });
    await waitFor(() => expect(heading()).toBe("Jobs you are applying for"));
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

  it("keeps where it stands and the resume sent, and brings a removed application back with Undo", async () => {
    const user = userEvent.setup();
    seed({ ...sampleResume, info: { ...sampleResume.info, name: "Jane Doe" } });
    mount({ initial: { view: "jobs" } });
    await screen.findByText(/Nothing here yet/);
    await user.click(screen.getByRole("button", { name: "Add a job" }));
    await user.type(screen.getByLabelText("Company"), "Acme");
    await user.type(screen.getByLabelText("Role"), "Engineer");
    await user.click(screen.getByRole("button", { name: "Add" }));
    await waitFor(() => expect(heading()).toBe("Engineer, Acme"));
    await user.selectOptions(screen.getByLabelText("Where it stands"), "interview");
    // The resume that is open is the one sent.
    expect(screen.getByLabelText("Resume sent")).toHaveDisplayValue("Jane Doe");
    const stored = () => JSON.parse(localStorage.getItem("jobs:v1"));
    expect(stored()[0]).toMatchObject({ company: "Acme", role: "Engineer", status: "interview", resume: "main" });

    await user.click(screen.getByRole("button", { name: "Remove this application" }));
    await waitFor(() => expect(heading()).toBe("Jobs you are applying for"));
    expect(stored()).toHaveLength(0);
    expect(screen.getByText("Application removed")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Undo" }));
    await waitFor(() => expect(stored().map((j) => j.company)).toEqual(["Acme"]));
  });

  it("keeps interviews, contacts and a follow-up date, shows what is due, and brings a removed one back", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 15, 12));
    try {
      seed();
      localStorage.setItem(
        "jobs:v1",
        JSON.stringify([
          { id: "a", status: "applied", company: "Later", followUp: "2026-12-30" },
          { id: "b", status: "applied", company: "Old", role: "Dev" },
          { id: "c", status: "interview", company: "Due", followUp: "2026-12-14" },
        ])
      );
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      mount({ initial: { view: "jobs" } });
      // Older saved applications load as they were, and the one whose follow-up date has passed comes first.
      const rows = await screen.findAllByRole("button", { name: /, (Applied|Interview|To apply|Offer|Rejected|Withdrawn|Closed)/ });
      expect(rows.map((r) => r.textContent)[0]).toMatch(/Due/);
      expect(rows[0].textContent).toMatch(/due/i);
      expect(screen.getByRole("button", { name: /^Dev, Old/ })).toBeTruthy();

      await user.click(screen.getByRole("button", { name: /^Dev, Old/ }));
      await waitFor(() => expect(heading()).toBe("Dev, Old"));
      fireEvent.change(screen.getByLabelText("Follow up on"), { target: { value: "2026-12-10" } });
      await user.click(screen.getByRole("button", { name: "Add an interview" }));
      fireEvent.change(screen.getByLabelText("Date and time"), { target: { value: "2026-12-18T14:30" } });
      await user.selectOptions(screen.getByLabelText("Kind"), "video");
      const interview = screen.getByRole("group", { name: "Interviews 1" });
      await user.type(within(interview).getByLabelText("Notes"), "With Sam");
      await user.click(screen.getByRole("button", { name: "Add a contact" }));
      const contact = screen.getByRole("group", { name: "Contacts 1" });
      await user.type(within(contact).getByLabelText("Name"), "Sam Lee");
      await user.type(within(contact).getByLabelText("Role"), "Recruiter");
      await user.type(within(contact).getByLabelText("Email or link"), "sam@example.com");

      const old = () => JSON.parse(localStorage.getItem("jobs:v1")).find((j) => j.id === "b");
      expect(old().followUp).toBe("2026-12-10");
      expect(old().interviews).toEqual([expect.objectContaining({ when: "2026-12-18T14:30", kind: "video", notes: "With Sam" })]);
      expect(old().contacts).toEqual([expect.objectContaining({ name: "Sam Lee", role: "Recruiter", contact: "sam@example.com" })]);

      await user.click(screen.getByRole("button", { name: "Remove interview 1" }));
      expect(screen.getByText("Interview removed")).toBeTruthy();
      expect(old().interviews).toEqual([]);
      await user.click(screen.getByRole("button", { name: "Undo" }));
      expect(old().interviews).toHaveLength(1);
      await user.click(screen.getByRole("button", { name: "Remove contact Sam Lee" }));
      expect(screen.getByText("Contact removed")).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it("shows which terms of a pasted job ad the resume has and lacks, and keeps the ad", async () => {
    seed({ mode: "professional", info: { name: "Jane Doe" }, skills: ["Python", "Kafka"], experience: [{ postname: "Engineer", company: "Acme", expdesc: "Built pipelines on AWS" }] });
    localStorage.setItem("jobs:v1", JSON.stringify([{ id: "a", status: "applied", company: "X", role: "Y", resume: "main" }]));
    mount({ initial: { view: "jobs", params: { id: "a" } } });
    const ad = "We build pipelines. You will use Python, Kafka, Airflow and Snowflake on AWS every day.";
    fireEvent.change(await screen.findByLabelText("The job ad"), { target: { value: ad } });
    const match = screen.getByRole("group", { name: "Keyword match" });
    expect(within(match).getByRole("status")).toHaveTextContent("3 of 5 terms from the ad are in this resume.");
    const [missing, present] = within(match).getAllByRole("list");
    expect(within(missing).getAllByRole("listitem").map((li) => li.textContent).sort()).toEqual(["Airflow", "Snowflake"]);
    expect(within(present).getAllByRole("listitem").map((li) => li.textContent).sort()).toEqual(["AWS", "Kafka", "Python"]);
    expect(JSON.parse(localStorage.getItem("jobs:v1"))[0].ad).toBe(ad);
  });

  it("refuses an applications file over the size limit before reading it", async () => {
    const user = userEvent.setup({ applyAccept: false });
    seed();
    mount({ initial: { view: "jobs" } });
    await screen.findByText(/Nothing here yet/);
    const big = new File(["{}"], "applications.json", { type: "application/json" });
    Object.defineProperty(big, "size", { value: 300 * 1024 * 1024 });
    const read = vi.spyOn(big, "text");
    await user.upload(screen.getByLabelText("Open an applications file"), big);
    expect(await screen.findByRole("alert")).toHaveTextContent(/too big to read/i);
    expect(read).not.toHaveBeenCalled();
  });

  it("opens an applications file from the plugin, adds only what is new, and keeps the resume file name", async () => {
    const user = userEvent.setup({ applyAccept: false });
    seed();
    mount({ initial: { view: "jobs" } });
    await screen.findByText(/Nothing here yet/);
    expect(screen.queryByRole("button", { name: "Save a copy" })).toBeNull();
    const file = { format: "shortlist-applications", version: 1, applications: [{ id: "k3j9x2ab", status: "applied", company: "Acme", role: "PM", resume: "resume.acme.json" }] };
    const input = screen.getByLabelText("Open an applications file");
    await user.upload(input, new File([JSON.stringify(file)], "applications.json", { type: "application/json" }));
    expect(await screen.findByText("Added 1 application.")).toHaveAttribute("role", "status");
    expect(screen.getByRole("button", { name: /^PM, Acme/ })).toBeTruthy();

    await user.upload(input, new File([JSON.stringify(file)], "applications.json", { type: "application/json" }));
    expect(await screen.findByText(/^Nothing new to add. 1 application was already here/)).toHaveAttribute("role", "status");
    await user.upload(input, new File(["{"], "x.json", { type: "application/json" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("isn't valid JSON");
    expect(JSON.parse(localStorage.getItem("jobs:v1"))).toHaveLength(1);
    expect(JSON.parse(localStorage.getItem("jobs:v1"))[0].resume).toBe("resume.acme.json");
  });
});
