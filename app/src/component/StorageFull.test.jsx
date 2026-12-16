// When the browser won't take another write, the page still shows the edits but
// storage holds an older copy. Everything made from the resume must use the one
// on screen, and nothing may throw those edits away without a backup file.
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import Homepage from "./Homepage";
import { decodeShare } from "../resume/share";

let full; // storage keys that refuse a write
let allFull;
let blobs;
let names;

beforeEach(() => {
  localStorage.clear();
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

const switcher = () => screen.getByRole("button", { name: /switch or manage resumes/i });
const button = (name) => screen.getByRole("button", { name, hidden: true });
const nameField = () => screen.getByLabelText("Name");
const blocked = () => screen.queryByText(/save a backup file first/i);
// jsdom doesn't open or close popovers: tell the panel it closed, as a browser does.
const closePanel = () => fireEvent(document.querySelector(".resumes-panel"), Object.assign(new Event("toggle"), { newState: "closed" }));

// "Jane Doe" is saved; then the first resume's key refuses writes and the name is edited.
async function editedWhileFull(user) {
  render(<Homepage />);
  await user.type(nameField(), "Jane Doe");
  full.add("resume:v2");
  await user.type(nameField(), " EDITED");
  expect(screen.getByText(/Not saved: storage is full/)).toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem("resume:v2")).info.name).toBe("Jane Doe");
}

test("the not-saved message has a button that saves a backup file of what is on screen", async () => {
  const user = userEvent.setup();
  await editedWhileFull(user);
  await user.click(screen.getByRole("button", { name: "Save a backup file" }));
  expect(names.at(-1)).toBe("jane-doe-edited.json");
  expect(JSON.parse(await blobs.at(-1).text()).resume.info.name).toBe("Jane Doe EDITED");
});

test("Save file, JSON Resume, text, Word and the share link use what is on screen", async () => {
  const user = userEvent.setup();
  await editedWhileFull(user);
  await user.click(switcher());

  await user.click(button("Save file"));
  expect(names.at(-1)).toBe("jane-doe-edited.json");
  expect(JSON.parse(await blobs.at(-1).text()).resume.info.name).toBe("Jane Doe EDITED");

  await user.click(button("Save as JSON Resume"));
  expect(JSON.parse(await blobs.at(-1).text()).basics.name).toBe("Jane Doe EDITED");

  await user.click(button("Save as text"));
  expect(await blobs.at(-1).text()).toMatch(/^Jane Doe EDITED\n/);

  await user.click(button("Save as Word"));
  await vi.waitFor(() => expect(names.at(-1)).toBe("jane-doe-edited.docx"));

  fireEvent.click(button("Share by link"));
  const link = (await screen.findByDisplayValue(/#r=/)).value;
  const shared = await decodeShare(link.slice(link.indexOf("#r=") + 3));
  expect(shared.resume.info.name).toBe("Jane Doe EDITED");

  const writeText = vi.fn(() => Promise.resolve());
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  await user.click(button("Copy as plain text"));
  expect(writeText).toHaveBeenCalledWith(expect.stringMatching(/^Jane Doe EDITED\n/));
});

test("Duplicate copies what is on screen", async () => {
  const user = userEvent.setup();
  await editedWhileFull(user);
  await user.click(switcher());
  await user.click(button("Duplicate"));
  const index = JSON.parse(localStorage.getItem("resumes:index"));
  expect(index.items).toHaveLength(2);
  expect(JSON.parse(localStorage.getItem(`resume:v2:${index.active}`)).info.name).toBe("Jane Doe EDITED");
  expect(nameField()).toHaveValue("Jane Doe EDITED");
});

test("Duplicate says so when there is no room for the copy either", async () => {
  const user = userEvent.setup();
  await editedWhileFull(user);
  allFull = true;
  await user.click(switcher());
  await user.click(button("Duplicate"));
  expect(screen.getByRole("alert", { hidden: true })).toHaveTextContent(/isn't enough storage space .* copy/i);
  expect(JSON.parse(localStorage.getItem("resumes:index") ?? '{"items":[1]}').items).toHaveLength(1);
  expect(nameField()).toHaveValue("Jane Doe EDITED");
});

test("switching, a new resume, delete and open file are blocked until a backup file is saved", async () => {
  const user = userEvent.setup();
  render(<Homepage />);
  await user.type(nameField(), "Jane Doe");
  await user.click(switcher());
  await user.click(button("New"));
  await user.type(nameField(), "Second");
  const { active } = JSON.parse(localStorage.getItem("resumes:index"));
  full.add(`resume:v2:${active}`);
  await user.type(nameField(), " EDITED");
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
  const items = () => JSON.parse(localStorage.getItem("resumes:index")).items.length;

  for (const attempt of [
    () => user.click(button(/^jane doe/i)), // switch to the other resume
    () => user.click(button("New")),
    () => user.click(button("Delete")),
    () => user.click(button("Open file")),
  ]) {
    await user.click(switcher());
    await attempt();
    expect(screen.getByRole("alert", { hidden: true })).toHaveTextContent(/save a backup file first/i);
    expect(nameField()).toHaveValue("Second EDITED");
    expect(items()).toBe(2);
    closePanel();
  }
  expect(confirm).not.toHaveBeenCalled();

  // With a backup file saved, switching goes ahead.
  await user.click(switcher());
  await user.click(button("Save file"));
  expect(JSON.parse(await blobs.at(-1).text()).resume.info.name).toBe("Second EDITED");
  await user.click(button(/^jane doe/i));
  expect(nameField()).toHaveValue("Jane Doe");
  expect(blocked()).toBeNull();
});

test("an edit after the backup file asks for a new one", async () => {
  const user = userEvent.setup();
  await editedWhileFull(user);
  await user.click(screen.getByRole("button", { name: "Save a backup file" }));
  await user.type(nameField(), "!");
  await user.click(switcher());
  await user.click(button("New"));
  expect(screen.getByRole("alert", { hidden: true })).toHaveTextContent(/save a backup file first/i);
  expect(nameField()).toHaveValue("Jane Doe EDITED!");
});

test("nothing is blocked while the resume is saved", async () => {
  const user = userEvent.setup();
  render(<Homepage />);
  await user.type(nameField(), "Jane Doe");
  expect(screen.queryByRole("button", { name: "Save a backup file" })).toBeNull();
  await user.click(switcher());
  await user.click(button("New"));
  expect(nameField()).toHaveValue("");
  expect(blocked()).toBeNull();
});
