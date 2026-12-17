// Ported from the earlier StorageFull tests: when the browser will not take another write, the
// page still shows the edits but storage holds an older copy. Everything made from the resume must use
// the one on screen, and nothing may throw those edits away without a backup file.
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { decodeShare } from "../../resume/share";
import { mount, sampleResume, seed } from "../testing";

let full;
let allFull;
let blobs;
let names;

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  full = new Set();
  allFull = false;
  const setItem = Storage.prototype.setItem;
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (key, value) {
    if (allFull || full.has(key)) throw new DOMException("full", "QuotaExceededError");
    return setItem.call(this, key, value);
  });
  blobs = [];
  names = [];
  URL.createObjectURL = vi.fn((b) => (blobs.push(b), "blob:x"));
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function () {
    names.push(this.download);
  });
});
afterEach(() => vi.restoreAllMocks());

const jobTitle = () => screen.getByLabelText("Job title");
const button = (name) => screen.getByRole("button", { name });
const heading = () => document.querySelector("[data-panel-heading]").textContent;
const stored = () => JSON.parse(localStorage.getItem("resume:v2"));
const index = () => JSON.parse(localStorage.getItem("resumes:index"));
// The screen's own message (the bar above it has its own "device is full" alert).
const alertHere = () => waitFor(() => expect(document.querySelector(".resumes-view [role=alert]")).not.toBeNull()).then(() => within(document.querySelector(".resumes-view")).getByRole("alert"));
const openResumes = async (user) => {
  await user.click(screen.getByRole("button", { name: /Your resumes/ }));
  await waitFor(() => expect(heading()).toBe("Your resumes"));
};

// The resume is saved; then its key refuses writes and the job title is edited.
async function editedWhileFull(user) {
  seed();
  mount({ initial: { view: "write/experience" } });
  await screen.findByLabelText("Job title");
  full.add("resume:v2");
  await user.type(jobTitle(), " EDITED");
  await waitFor(() => expect(screen.getAllByText(/device is full/i).length).toBeGreaterThan(0));
  expect(stored().experience[0].postname).toBe("Senior Product Manager");
}
const onScreen = "Senior Product Manager EDITED";

describe("Your resumes while the device is full", () => {
  it("makes every file from what is on screen", async () => {
    const user = userEvent.setup();
    await editedWhileFull(user);
    await openResumes(user);

    await user.click(button("Save a backup"));
    expect(JSON.parse(await blobs.at(-1).text()).resume.experience[0].postname).toBe(onScreen);
    expect(names.at(-1)).toMatch(/\.json$/);

    await user.click(button("Save as JSON Resume"));
    expect(JSON.parse(await blobs.at(-1).text()).work[0].position).toBe(onScreen);

    await user.click(button("Save as text"));
    expect(await blobs.at(-1).text()).toContain(onScreen);

    await user.click(button("Save as Word"));
    await vi.waitFor(() => expect(names.at(-1)).toMatch(/\.docx$/));

    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    await user.click(button("Copy as plain text"));
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining(onScreen));
  });

  it("duplicates what is on screen", async () => {
    const user = userEvent.setup();
    await editedWhileFull(user);
    await openResumes(user);
    await user.click(button("Duplicate"));
    expect(index().items).toHaveLength(2);
    const copy = JSON.parse(localStorage.getItem(`resume:v2:${index().active}`));
    expect(copy.experience[0].postname).toBe(onScreen);
  });

  it("says so when there is no room for the copy either", async () => {
    const user = userEvent.setup();
    await editedWhileFull(user);
    await openResumes(user);
    allFull = true;
    await user.click(button("Duplicate"));
    expect(await alertHere()).toHaveTextContent(/not enough storage space .* copy/i);
    expect(JSON.parse(localStorage.getItem("resumes:index") ?? '{"items":[1]}').items).toHaveLength(1);
  });

  it("holds back switching, a new resume, delete, clear and open file until a backup file is saved", async () => {
    const user = userEvent.setup();
    seed();
    seed({ ...sampleResume, info: { ...sampleResume.info, name: "Other Person" } });
    localStorage.setItem("resumes:index", JSON.stringify({ active: "main", items: [{ id: "main", name: "" }, { id: "b", name: "Second" }] }));
    localStorage.setItem("resume:v2:b", JSON.stringify(sampleResume));
    mount({ initial: { view: "write/experience" } });
    await screen.findByLabelText("Job title");
    full.add("resume:v2");
    await user.type(jobTitle(), " EDITED");
    await openResumes(user);

    const attempts = [
      () => user.click(button(/^Second/)),
      () => user.click(button("New resume")),
      () => user.click(button("Delete this resume")),
      () => user.click(button("Clear this resume")),
      () => user.click(button("Open a backup")),
    ];
    for (const attempt of attempts) {
      await attempt();
      expect(await alertHere()).toHaveTextContent(/save a backup file first/i);
      expect(index().items).toHaveLength(2);
      expect(index().active).toBe("main");
      await user.click(within(await alertHere()).getByRole("button", { name: "Hide this message" }));
    }

    // With a backup file saved, switching goes ahead.
    await user.click(button("Save a backup"));
    expect(JSON.parse(await blobs.at(-1).text()).resume.experience[0].postname).toBe(onScreen);
    await user.click(button(/^Second/));
    await waitFor(() => expect(index().active).toBe("b"));
  });

  it("asks for a new backup file after another edit", async () => {
    const user = userEvent.setup();
    await editedWhileFull(user);
    await openResumes(user);
    await user.click(button("Save a backup"));
    await user.click(button("Back to writing"));
    await screen.findByLabelText("Job title");
    await user.type(jobTitle(), "!");
    await openResumes(user);
    await user.click(button("New resume"));
    expect(await alertHere()).toHaveTextContent(/save a backup file first/i);
  });
});

describe("Your resumes", () => {
  it("is not held back while the resume is saved: new, duplicate, rename, switch, delete and undo", async () => {
    const user = userEvent.setup();
    seed();
    mount({ initial: { view: "resumes" } });
    await waitFor(() => expect(heading()).toBe("Your resumes"));
    await user.click(button("Duplicate"));
    await waitFor(() => expect(index().items).toHaveLength(2));
    await openResumes(user);
    await user.type(screen.getByLabelText("Name this resume"), "Product roles");
    await waitFor(() => expect(index().items.at(-1).name).toBe("Maya Okafor (copy)Product roles"));
    expect(document.querySelector(".resumes-view [role=alert]")).toBeNull();
    await user.click(button("Delete this resume"));
    await waitFor(() => expect(index().items).toHaveLength(1));
    // the deleted one can be brought back
    await user.click(await screen.findByRole("button", { name: "Undo" }));
    await waitFor(() => expect(index().items).toHaveLength(2));
  });

  it("clears the resume, with an undo", async () => {
    const user = userEvent.setup();
    seed();
    mount({ initial: { view: "resumes" } });
    await waitFor(() => expect(heading()).toBe("Your resumes"));
    await user.click(button("Clear this resume"));
    await waitFor(() => expect(stored().experience.every((e) => !e.postname)).toBe(true));
    await user.click(await screen.findByRole("button", { name: "Undo" }));
    await waitFor(() => expect(stored().experience[0].postname).toBe("Senior Product Manager"));
  });

  it("keeps the old resume in the list after Clear, and drops Undo once new words are typed", async () => {
    const user = userEvent.setup();
    seed();
    mount({ initial: { view: "resumes" } });
    await waitFor(() => expect(heading()).toBe("Your resumes"));
    await user.click(button("Clear this resume"));
    await waitFor(() => expect(stored().experience.every((e) => !e.postname)).toBe(true));
    expect(index().items.some((i) => /before clearing/.test(i.name))).toBe(true);
    expect(index().active).toBe("main");
    await user.click(await screen.findByLabelText("Job title"));
    await user.keyboard("Typed after clear");
    await waitFor(() => expect(screen.queryByRole("button", { name: "Undo" })).toBeNull());
    expect(stored().experience[0].postname).toBe("Typed after clear");
  });

  it("opens a backup file as a new resume and says why one cannot be read", async () => {
    const user = userEvent.setup();
    seed();
    mount({ initial: { view: "resumes" } });
    await waitFor(() => expect(heading()).toBe("Your resumes"));
    const input = screen.getByLabelText("Open a resume backup file");
    const backup = JSON.stringify({ format: "shortlist", version: 1, exportedAt: "2026-01-01", name: "From file", resume: { ...sampleResume, info: { name: "Ada Lovelace" } } });
    await user.upload(input, new File([backup], "b.json", { type: "application/json" }));
    await waitFor(() => expect(index().items).toHaveLength(2));
    expect(index().items.at(-1).name).toBe("From file");
    await openResumes(user);
    await user.upload(screen.getByLabelText("Open a resume backup file"), new File(["not a resume"], "x.json", { type: "application/json" }));
    expect(await alertHere()).toBeInTheDocument();
  });

  it("refuses a backup file over the size limit before reading it", async () => {
    const user = userEvent.setup();
    seed();
    mount({ initial: { view: "resumes" } });
    await waitFor(() => expect(heading()).toBe("Your resumes"));
    const big = new File(["{}"], "huge.json", { type: "application/json" });
    Object.defineProperty(big, "size", { value: 300 * 1024 * 1024 });
    const read = vi.spyOn(big, "text");
    await user.upload(screen.getByLabelText("Open a resume backup file"), big);
    expect(await alertHere()).toHaveTextContent(/too big to read/i);
    expect(read).not.toHaveBeenCalled();
  });

  it("refuses a PDF over the size limit before reading it, as it does a backup file", async () => {
    const user = userEvent.setup();
    seed();
    mount({ initial: { view: "resumes" } });
    await waitFor(() => expect(heading()).toBe("Your resumes"));
    const big = new File(["%PDF-"], "big.pdf", { type: "application/pdf" });
    Object.defineProperty(big, "size", { value: 300 * 1024 * 1024 });
    const read = vi.spyOn(big, "arrayBuffer");
    await user.upload(screen.getByLabelText("Open a resume backup file"), big);
    expect(await alertHere()).toHaveTextContent(/too big to read/i);
    expect(read).not.toHaveBeenCalled();
  });

  it("opens a backup from the first release and a JSON Resume file from another builder", async () => {
    const user = userEvent.setup();
    seed();
    mount({ initial: { view: "resumes" } });
    await waitFor(() => expect(heading()).toBe("Your resumes"));
    const input = () => screen.getByLabelText("Open a resume backup file");
    const first = { format: "custom-resume-generator", version: 1, name: "Imported", resume: { info: { name: "Sam Lee" } } };
    await user.upload(input(), new File([JSON.stringify(first)], "b.json", { type: "application/json" }));
    await waitFor(() => expect(index().items.map((i) => i.name)).toEqual(expect.arrayContaining(["Imported"])));
    await openResumes(user);
    const other = { basics: { name: "Ana Costa", label: "Data Engineer" }, work: [{ name: "Fieldwise", position: "Data Engineer", startDate: "2021-03" }] };
    await user.upload(input(), new File([JSON.stringify(other)], "resume.json", { type: "application/json" }));
    await waitFor(() => expect(index().items).toHaveLength(3));
    expect(index().items.at(-1).name).toMatch(/Ana Costa \(imported\)/i);
  });

  it("opens a PDF the engine printed as its resume, and explains any other PDF", async () => {
    const { PDFDocument } = await import("pdf-lib");
    const make = async (attach) => {
      const doc = await PDFDocument.create();
      doc.addPage();
      if (attach) await doc.attach(btoa(attach), "shortlist-resume.json", { mimeType: "application/json", afRelationship: "Source" });
      return doc.save();
    };
    const user = userEvent.setup();
    seed();
    mount({ initial: { view: "resumes" } });
    await waitFor(() => expect(heading()).toBe("Your resumes"));
    await user.upload(screen.getByLabelText("Open a resume backup file"), new File([await make()], "browser.pdf", { type: "application/pdf" }));
    expect(await alertHere()).toHaveTextContent(/no GleamCV resume data/);
    const backup = { format: "shortlist", version: 1, name: "From PDF", resume: { info: { name: "Rae Park" } } };
    await user.upload(screen.getByLabelText("Open a resume backup file"), new File([await make(JSON.stringify(backup))], "cv.pdf", { type: "application/pdf" }));
    await waitFor(() => expect(index().items.at(-1).name).toBe("From PDF"));
  });

  it("opens the resume that was open before a reload", async () => {
    const user = userEvent.setup();
    seed();
    const first = mount({ initial: { view: "resumes" } });
    await waitFor(() => expect(heading()).toBe("Your resumes"));
    await user.click(screen.getByRole("button", { name: "New resume" }));
    await waitFor(() => expect(index().items).toHaveLength(2));
    const second = index().active;
    first.unmount();
    mount({ initial: { view: "write/about" } });
    await screen.findByLabelText("Your name");
    expect(index().active).toBe(second);
    expect(screen.getByLabelText("Your name")).toHaveValue("");
  });

  it("keeps the dangerous buttons apart, at the end", async () => {
    seed();
    mount({ initial: { view: "resumes" } });
    await waitFor(() => expect(heading()).toBe("Your resumes"));
    const danger = document.querySelector(".resumes-danger");
    expect(within(danger).getAllByRole("button").map((b) => b.textContent)).toEqual(["Clear this resume", "Delete this resume", "Erase everything in this browser"]);
    expect(document.querySelector(".pane").lastElementChild).toBe(danger);
  });

  it("shares by opening the link screen", async () => {
    const user = userEvent.setup();
    seed();
    mount({ initial: { view: "resumes" } });
    await waitFor(() => expect(heading()).toBe("Your resumes"));
    await user.click(button("Share by link"));
    await waitFor(() => expect(heading()).toMatch(/link/i));
  });

  it("makes the share link from what is on screen, not from the last copy that was stored", async () => {
    const user = userEvent.setup();
    await editedWhileFull(user);
    await openResumes(user);
    await user.click(button("Share by link"));
    const link = (await screen.findByLabelText("Your link")).value;
    const shared = await decodeShare(link.slice(link.indexOf("#r=") + 3));
    expect(shared.resume.experience[0].postname).toBe(onScreen);
  });
});
