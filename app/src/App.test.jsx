import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, test, expect, vi } from "vitest";
import App from "./App";
import { panelRight } from "./component/ThemePicker";

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

const preview = () => document.querySelector(".resume");
const tab = (name) => screen.getByRole("tab", { name });
const printButton = () => screen.getByRole("button", { name: "Print / PDF" });

test("renders the editor with Profile selected and Print disabled while empty", () => {
  render(<App />);
  expect(screen.getByText(/^shortlist$/i, { selector: "span.brand-name" })).toBeInTheDocument();
  expect(tab("Profile")).toHaveAttribute("aria-selected", "true");
  expect(printButton()).toBeDisabled();
  expect(screen.getByText(/your resume starts here/i)).toBeInTheDocument();
});

test("profile typed in the editor shows in the preview and enables Print", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.type(screen.getByLabelText("Name"), "Jane Doe");
  await user.type(screen.getByLabelText("Email"), "jane@example.com");
  expect(within(preview()).getByRole("heading", { name: "Jane Doe" })).toBeInTheDocument();
  expect(within(preview()).getByText("jane@example.com").closest("a")).toHaveAttribute(
    "href",
    "mailto:jane@example.com"
  );
  expect(printButton()).toBeEnabled();
  expect(screen.queryByText(/your resume starts here/i)).not.toBeInTheDocument();
});

test("arrow keys move between section tabs", async () => {
  const user = userEvent.setup();
  render(<App />);
  tab("Profile").focus();
  await user.keyboard("{ArrowRight}");
  expect(tab("Experience")).toHaveAttribute("aria-selected", "true");
  expect(tab("Experience")).toHaveFocus();
});

test("a later certificate can be edited and 'Certified by' is shown", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(tab("Certificates"));
  await user.click(screen.getByRole("button", { name: /add certificate/i }));
  await user.type(screen.getAllByLabelText("Name")[1], "AWS Developer");
  await user.type(screen.getAllByLabelText("Certified by")[1], "Amazon");
  expect(within(preview()).getByText("Certificates")).toBeInTheDocument();
  expect(within(preview()).getByText("AWS Developer")).toBeInTheDocument();
  expect(within(preview()).getByText("Amazon")).toBeInTheDocument();
});

test("each entry links to its own URL", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(tab("Projects"));
  await user.type(screen.getByLabelText("Name"), "First");
  await user.type(screen.getByLabelText("Link"), "https://first.example");
  await user.click(screen.getByRole("button", { name: /add project/i }));
  await user.type(screen.getAllByLabelText("Name")[1], "Second");
  await user.type(screen.getAllByLabelText("Link")[1], "https://second.example");
  expect(within(preview()).getByRole("link", { name: "First link" })).toHaveAttribute("href", "https://first.example");
  expect(within(preview()).getByRole("link", { name: "Second link" })).toHaveAttribute("href", "https://second.example");
});

test("entries can be added and removed", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(tab("Education"));
  expect(screen.getAllByLabelText("School")).toHaveLength(1);
  await user.click(screen.getByRole("button", { name: /add education/i }));
  expect(screen.getAllByLabelText("School")).toHaveLength(2);
  await user.type(screen.getAllByLabelText("School")[1], "MIT");
  expect(screen.getByText("MIT", { selector: ".entry-title" })).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Remove education 1" }));
  expect(screen.getAllByLabelText("School")).toHaveLength(1);
  expect(screen.getByLabelText("School")).toHaveValue("MIT");
});

test("skills can be added with Enter and removed", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(tab("Skills"));
  await user.type(screen.getByLabelText("Add a skill"), "React{Enter}");
  expect(within(preview()).getByText("React")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Remove React" }));
  expect(within(preview()).queryByText("React")).not.toBeInTheDocument();
});

test("data survives a reload; Clear all asks first", async () => {
  const user = userEvent.setup();
  const { unmount } = render(<App />);
  await user.type(screen.getByLabelText("Name"), "Jane");
  unmount();

  render(<App />);
  expect(screen.getByLabelText("Name")).toHaveValue("Jane");

  const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false);
  await user.click(screen.getByRole("button", { name: /clear all/i }));
  expect(confirm).toHaveBeenCalled();
  expect(screen.getByLabelText("Name")).toHaveValue("Jane");

  confirm.mockReturnValueOnce(true);
  await user.click(screen.getByRole("button", { name: /clear all/i }));
  expect(screen.getByLabelText("Name")).toHaveValue("");
});

test("Home and End jump to the first and last section", async () => {
  const user = userEvent.setup();
  render(<App />);
  tab("Profile").focus();
  await user.keyboard("{End}");
  // Professional mode (the default) ends with Projects.
  expect(tab("Projects")).toHaveAttribute("aria-selected", "true");
  await user.keyboard("{Home}");
  expect(tab("Profile")).toHaveAttribute("aria-selected", "true");
});

test("a removed entry can be brought back with Undo", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(tab("Experience"));
  await user.type(screen.getByLabelText("Job title"), "Engineer");
  expect(within(preview()).getByText("Engineer")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Remove experience 1" }));
  expect(within(preview()).queryByText("Engineer")).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Undo" }));
  expect(within(preview()).getByText("Engineer")).toBeInTheDocument();
});

test("experience lines become bullets and bare links get https", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.type(screen.getByLabelText("GitHub"), "github.com/jane");
  expect(within(preview()).getByText("github.com/jane").closest("a")).toHaveAttribute("href", "https://github.com/jane");
  await user.click(tab("Experience"));
  await user.type(screen.getByLabelText("Job title"), "Dev");
  await user.type(screen.getByLabelText("What you did"), "Shipped A{Enter}- Shipped B");
  const items = within(preview()).getAllByRole("listitem").map((li) => li.textContent);
  // Each bullet carries an invisible real "•", for the PDF's text layer.
  expect(items).toEqual(expect.arrayContaining(["•Shipped A", "•Shipped B"]));
  const shipped = within(preview()).getAllByRole("listitem").find((li) => li.textContent.includes("Shipped A"));
  expect(shipped.querySelector(".r-bm")).toHaveAttribute("aria-hidden", "true");
});

test("sections with content are marked in the tab list", async () => {
  const user = userEvent.setup();
  render(<App />);
  expect(tab("Profile")).not.toHaveTextContent(/has content/);
  await user.type(screen.getByLabelText("Name"), "Jane");
  expect(screen.getByRole("tab", { name: /profile, has content/i })).toBeInTheDocument();
});

test("audience mode reorders tabs and resume sections without losing content", async () => {
  const user = userEvent.setup();
  render(<App />);
  const tabNames = () => screen.getAllByRole("tab").map((t) => t.textContent.replace(/, has content/, ""));
  const headings = () => within(preview()).queryAllByRole("heading", { level: 2 }).map((h) => h.textContent);
  expect(tabNames()[1]).toBe("Experience");

  await user.click(tab("Experience"));
  await user.type(screen.getByLabelText("Job title"), "Barista");
  await user.click(tab("Education"));
  await user.type(screen.getByLabelText("School"), "MIT");
  expect(headings()).toEqual(["Experience", "Education"]);

  await user.click(screen.getByRole("radio", { name: "Student" }));
  expect(tabNames()[1]).toBe("Education");
  expect(headings()).toEqual(["Education", "Experience"]);
  expect(preview()).toHaveAttribute("data-layout", "single");

  await user.click(screen.getByRole("radio", { name: "Developer" }));
  expect(tabNames()[1]).toBe("Projects");
  expect(preview()).toHaveAttribute("data-layout", "two-column");
  expect(within(preview()).getByText("Barista")).toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem("resume:v2")).mode).toBe("developer");
});

test("holding Clear all for two seconds clears without asking; letting go early does nothing", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.type(screen.getByLabelText("Name"), "Jane");
  const confirm = vi.spyOn(window, "confirm");
  vi.useFakeTimers();
  try {
    const clear = screen.getByRole("button", { name: /clear all/i });
    fireEvent.pointerDown(clear, { button: 0, isPrimary: true });
    act(() => vi.advanceTimersByTime(1000));
    fireEvent.pointerUp(clear);
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByLabelText("Name")).toHaveValue("Jane");

    fireEvent.pointerDown(clear, { button: 0, isPrimary: true });
    act(() => vi.advanceTimersByTime(2000));
    fireEvent.pointerUp(clear);
    fireEvent.click(clear);
    expect(screen.getByLabelText("Name")).toHaveValue("");
    expect(confirm).not.toHaveBeenCalled();
  } finally {
    vi.useRealTimers();
  }
});

test("the audience mode can be changed with the arrow keys", async () => {
  const user = userEvent.setup();
  render(<App />);
  screen.getByRole("radio", { name: "Professional" }).focus();
  await user.keyboard("{ArrowRight}");
  expect(screen.getByRole("radio", { name: "Developer" })).toBeChecked();
  expect(preview()).toHaveAttribute("data-layout", "two-column");
});

test("tabs and the section heading show the print position, which follows the mode", async () => {
  const user = userEvent.setup();
  render(<App />);
  expect(tab("Experience")).toHaveAttribute("data-n", "02");
  expect(tab("Education")).toHaveAttribute("data-n", "04");
  await user.click(screen.getByRole("radio", { name: "Student" }));
  expect(tab("Education")).toHaveAttribute("data-n", "02");
  expect(tab("Experience")).toHaveAttribute("data-n", "05");
  await user.click(tab("Education"));
  expect(screen.getByRole("heading", { level: 2, name: "Education" }).textContent).toBe("02Education");
});

test("Clear all can be undone from the toast", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.type(screen.getByLabelText("Name"), "Jane");
  vi.spyOn(window, "confirm").mockReturnValueOnce(true);
  await user.click(screen.getByRole("button", { name: /clear all/i }));
  expect(screen.getByLabelText("Name")).toHaveValue("");
  expect(screen.getByText("Resume cleared")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Undo" }));
  expect(screen.getByLabelText("Name")).toHaveValue("Jane");
});

test("the top bar links to the landing page", () => {
  render(<App />);
  expect(screen.getByRole("link", { name: "About" })).toHaveAttribute("href", "welcome/");
});

test("away from the website, as in the local editor, the top bar links to it", () => {
  render(<App />);
  expect(screen.getByRole("link", { name: "Website" })).toHaveAttribute("href", "https://nasif-naseef.github.io/shortlist-resume/");
});

test("sections can be hidden, reordered and reset to the mode's order", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(tab(/^skills/i));
  await user.type(screen.getByLabelText(/add a skill/i), "Go{Enter}");
  const headings = () => [...preview().querySelectorAll("h2")].map((h) => h.textContent);
  expect(headings()).toContain("Skills");

  await user.click(screen.getByRole("button", { name: /add & arrange/i }));
  // Hide Skills: it leaves the page and its tab is marked, but the content stays.
  await user.click(screen.getByLabelText("Show Skills"));
  expect(headings()).not.toContain("Skills");
  expect(tab(/skills.*hidden from resume/i)).toHaveAttribute("data-n", "––");
  expect(screen.getByText(/hidden from your resume/i)).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Show on resume" }));
  expect(headings()).toContain("Skills");

  // Professional order is Experience, Skills, ...; move Skills up past Experience.
  expect(tab(/^skills/i)).toHaveAttribute("data-n", "03");
  await user.click(screen.getByRole("button", { name: "Move Skills up", hidden: true }));
  expect(tab(/^skills/i)).toHaveAttribute("data-n", "02");
  expect(tab(/^experience/i)).toHaveAttribute("data-n", "03");

  // The arrangement survives a reload.
  const saved = JSON.parse(localStorage.getItem("resume:v2"));
  expect(saved.sections.order.slice(0, 2)).toEqual(["skills", "experience"]);

  await user.click(screen.getByRole("button", { name: /use the professional order/i, hidden: true }));
  expect(tab(/^skills/i)).toHaveAttribute("data-n", "03");
});

test("switching audience mode drops a custom order but keeps hidden sections", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(screen.getByRole("button", { name: /add & arrange/i }));
  await user.click(screen.getByRole("button", { name: "Move Skills up", hidden: true }));
  await user.click(screen.getByLabelText("Show Achievements"));
  await user.click(screen.getByRole("radio", { name: /student/i }));
  const saved = JSON.parse(localStorage.getItem("resume:v2"));
  expect(saved.sections).toEqual({ order: null, hidden: ["achievements"], added: [], newPage: [] });
});

test("'Present' marks a current role and locks its end date", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(tab(/^experience/i));
  await user.type(screen.getByLabelText("Job title"), "Engineer");
  await user.type(screen.getByLabelText("From"), "2021");
  const to = screen.getByLabelText("To");
  await user.type(to, "2023");
  await user.click(screen.getByRole("checkbox", { name: "Present" }));
  expect(to).toBeDisabled();
  expect(to).toHaveValue("Present");
  expect(within(preview()).getByText("2021 – Present")).toBeInTheDocument();
  await user.click(screen.getByRole("checkbox", { name: "Present" }));
  expect(to).toBeEnabled();
  expect(to).toHaveValue("");
});

const openArrange = (user) => user.click(screen.getByRole("button", { name: /add & arrange/i }));
const hiddenButton = (name) => screen.getByRole("button", { name, hidden: true });

test("a section can start on a new page, but not in Developer's side column", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(tab(/^skills/i));
  await user.type(screen.getByLabelText(/add a skill/i), "Go{Enter}");
  await openArrange(user);
  const toggle = hiddenButton("Start Skills on a new page");
  expect(toggle).toHaveAttribute("aria-pressed", "false");
  await user.click(toggle);
  expect(toggle).toHaveAttribute("aria-pressed", "true");
  const section = () => within(preview()).getByRole("heading", { name: "Skills" }).closest("section");
  expect(section()).toHaveClass("r-new-page");
  expect(JSON.parse(localStorage.getItem("resume:v2")).sections.newPage).toEqual(["skills"]);

  // Developer puts Skills in the narrow side column: no new-page choice there, and it isn't applied.
  await user.click(screen.getByRole("radio", { name: /developer/i }));
  expect(screen.queryByRole("button", { name: "Start Skills on a new page", hidden: true })).not.toBeInTheDocument();
  expect(section()).not.toHaveClass("r-new-page");
  expect(hiddenButton("Start Experience on a new page")).toBeInTheDocument();
  // The choice is kept for the single-column modes.
  await user.click(screen.getByRole("radio", { name: /professional/i }));
  expect(section()).toHaveClass("r-new-page");
});

test("optional sections are added from the arrange panel and print", async () => {
  const user = userEvent.setup();
  render(<App />);
  expect(screen.queryByRole("tab", { name: /languages/i })).not.toBeInTheDocument();
  await openArrange(user);
  await user.click(hiddenButton("Languages"));
  // The new tab opens, ready to type in.
  expect(tab(/^languages/i)).toHaveAttribute("aria-selected", "true");
  await user.type(screen.getByLabelText("Language"), "Spanish");
  await user.type(screen.getByLabelText("Level"), "Fluent");
  expect(within(preview()).getByRole("heading", { name: "Languages" })).toBeInTheDocument();
  expect(within(preview()).getByText("Fluent")).toBeInTheDocument();

  // Removing it takes it off the page and out of the tabs, but keeps what was typed.
  await user.click(hiddenButton("Remove Languages"));
  expect(screen.queryByRole("tab", { name: /languages/i })).not.toBeInTheDocument();
  expect(within(preview()).queryByText("Spanish")).not.toBeInTheDocument();
  await user.click(hiddenButton("Languages"));
  expect(screen.getByLabelText("Language")).toHaveValue("Spanish");
});

test("interests are tags and volunteering roles print with bullets", async () => {
  const user = userEvent.setup();
  render(<App />);
  await openArrange(user);
  await user.click(hiddenButton("Interests"));
  await user.type(screen.getByLabelText(/add an interest/i), "Chess{Enter}");
  expect(within(preview()).getByText("Chess")).toBeInTheDocument();
  await user.click(hiddenButton("Volunteering"));
  await user.type(screen.getByLabelText("Role"), "Mentor");
  await user.type(screen.getByLabelText("What you did"), "Ran sessions{Enter}Wrote guides");
  expect(within(preview()).getByText("Wrote guides").tagName).toBe("LI");
});

test("a custom section can be named, filled, deleted and brought back", async () => {
  const user = userEvent.setup();
  render(<App />);
  await openArrange(user);
  await user.click(hiddenButton("Custom section"));
  expect(tab(/^untitled section/i)).toHaveAttribute("aria-selected", "true");
  await user.type(screen.getByLabelText("Section title"), "Publications");
  expect(tab(/^publications/i)).toBeInTheDocument();
  await user.type(screen.getByLabelText("Title"), "Calm interfaces");
  await user.type(screen.getByLabelText("Subtitle"), "UX Journal");
  expect(within(preview()).getByRole("heading", { name: "Publications" })).toBeInTheDocument();
  expect(within(preview()).getByText("Calm interfaces")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: /delete this section/i }));
  expect(screen.queryByRole("tab", { name: /publications/i })).not.toBeInTheDocument();
  expect(tab("Profile")).toHaveAttribute("aria-selected", "true");
  await user.click(screen.getByRole("button", { name: "Undo" }));
  expect(tab(/^publications/i)).toBeInTheDocument();
  expect(within(preview()).getByText("Calm interfaces")).toBeInTheDocument();
});

test("page options change the resume and are saved", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.type(screen.getByLabelText("Name"), "Jane");
  await user.click(screen.getByRole("radio", { name: "Centred", hidden: true }));
  await user.click(screen.getByRole("radio", { name: "Narrow", hidden: true }));
  await user.click(screen.getByRole("radio", { name: "Large", hidden: true }));
  await user.click(screen.getByRole("radio", { name: "Airy", hidden: true }));
  expect(preview()).toHaveAttribute("data-align", "center");
  expect(preview()).toHaveAttribute("data-margins", "narrow");
  expect(preview()).toHaveAttribute("data-spacing", "relaxed");
  expect(preview().querySelector(".r-zoom").style.zoom).toBe("1.07");
  const { theme } = JSON.parse(localStorage.getItem("resume:v2"));
  expect(theme).toMatchObject({ align: "center", margins: "narrow", size: "large", spacing: "relaxed", photo: "auto" });
});

test("a custom colour that's weak on white says so and can be darkened", async () => {
  localStorage.setItem("resume:v2", JSON.stringify({ info: { name: "Jane" }, theme: { primary: "#f4a261", secondary: "#34678c", activeIndex: -1 } }));
  const user = userEvent.setup();
  render(<App />);
  const warning = screen.getByText(/primary colour is hard to read on white/i, { selector: "span" });
  expect(warning).toHaveTextContent(/4\.5 : 1/);
  expect(screen.queryByText(/accent colour is faint/i)).not.toBeInTheDocument(); // #34678c passes
  await user.click(screen.getByRole("button", { name: "Darken it", hidden: true }));
  expect(screen.queryByText(/primary colour is hard to read/i)).not.toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem("resume:v2")).theme.primary).toMatch(/^#[0-9a-f]{6}$/);
  expect(JSON.parse(localStorage.getItem("resume:v2")).theme.primary).not.toBe("#f4a261");
});

test("the theme panel lines up with its button but never leaves the window", () => {
  expect(panelRight(1440, 1400)).toBe(40); // beside the button on a wide screen
  expect(panelRight(1440, 1438)).toBe(8); // never closer than 8px to the edge
  expect(panelRight(390, 288)).toBe(38); // phone: button at 288 would push a 344px panel 56px off the left
  expect(panelRight(320, 250)).toBe(8); // narrower than the panel: it shrinks to fit, 8px each side
});

test("hiding the photo removes it from the page but keeps it in the profile", async () => {
  localStorage.setItem("resume:v2", JSON.stringify({ info: { name: "Jane", photourl: "data:image/png;base64,AAAA" } }));
  const user = userEvent.setup();
  render(<App />);
  expect(preview().querySelector(".r-photo")).toBeInTheDocument();
  await user.click(screen.getByRole("radio", { name: "Hide", hidden: true }));
  expect(preview().querySelector(".r-photo")).not.toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem("resume:v2")).info.photourl).toContain("data:image");
});

test("descriptions support **bold**, *italic* and links, and Ctrl+B wraps a selection", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(tab(/^experience/i));
  await user.type(screen.getByLabelText("Job title"), "Engineer");
  const desc = screen.getByLabelText("What you did");
  fireEvent.change(desc, { target: { value: "Cut costs **40%**\n* *Led* the [migration](example.com/m)" } });
  const sheet = within(preview());
  expect(sheet.getByText("40%").tagName).toBe("STRONG");
  expect(sheet.getByText("Led").tagName).toBe("EM");
  expect(sheet.getByRole("link", { name: "migration" })).toHaveAttribute("href", "https://example.com/m");
  // The "* " bullet marker is stripped; the asterisks never print.
  expect(preview().textContent).not.toContain("*");

  fireEvent.change(desc, { target: { value: "Shipped fast" } });
  desc.setSelectionRange(8, 12);
  fireEvent.keyDown(desc, { key: "b", ctrlKey: true });
  expect(desc).toHaveValue("Shipped **fast**");
});

const switcher = () => screen.getByRole("button", { name: /switch or manage resumes/i });

test("several resumes: create, switch, duplicate, rename and delete, each saved separately", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.type(screen.getByLabelText("Name"), "Jane Doe");
  expect(switcher()).toHaveAccessibleName(/resume: jane doe/i);

  // A new resume starts blank and is saved under its own key.
  await user.click(switcher());
  await user.click(screen.getByRole("button", { name: "New", hidden: true }));
  expect(screen.getByLabelText("Name")).toHaveValue("");
  await user.type(screen.getByLabelText("Name"), "Second");
  expect(JSON.parse(localStorage.getItem("resume:v2")).info.name).toBe("Jane Doe");
  const index = JSON.parse(localStorage.getItem("resumes:index"));
  expect(index.items).toHaveLength(2);
  expect(JSON.parse(localStorage.getItem(`resume:v2:${index.active}`)).info.name).toBe("Second");

  // Switch back to the first.
  await user.click(switcher());
  await user.click(screen.getByRole("button", { name: /jane doe/i, hidden: true }));
  expect(screen.getByLabelText("Name")).toHaveValue("Jane Doe");

  // Duplicate copies the content and names the copy.
  await user.click(switcher());
  await user.click(screen.getByRole("button", { name: "Duplicate", hidden: true }));
  expect(screen.getByLabelText("Name")).toHaveValue("Jane Doe");
  expect(switcher()).toHaveAccessibleName(/jane doe \(copy\)/i);

  // Rename, then delete the copy (after confirming).
  fireEvent.change(screen.getByLabelText("Name this resume"), { target: { value: "Frontend roles" } });
  expect(switcher()).toHaveAccessibleName(/frontend roles/i);
  vi.spyOn(window, "confirm").mockReturnValue(true);
  await user.click(screen.getByRole("button", { name: "Delete", hidden: true }));
  expect(JSON.parse(localStorage.getItem("resumes:index")).items).toHaveLength(2);
  expect(switcher()).not.toHaveAccessibleName(/frontend roles/i);
});

test("the open resume is remembered across reloads", async () => {
  const user = userEvent.setup();
  const { unmount } = render(<App />);
  await user.click(switcher());
  await user.click(screen.getByRole("button", { name: "New", hidden: true }));
  await user.type(screen.getByLabelText("Name"), "Second");
  unmount();
  render(<App />);
  expect(screen.getByLabelText("Name")).toHaveValue("Second");
});

test("a backup file opens as a new resume; a bad file explains itself", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(switcher());
  const input = screen.getByLabelText("Open a resume backup file");
  await user.upload(input, new File(["not json"], "x.json", { type: "application/json" }));
  expect(await screen.findByRole("alert", { hidden: true })).toHaveTextContent(/isn't valid JSON/);

  const backup = { format: "custom-resume-generator", version: 1, name: "Imported", resume: { info: { name: "Sam Lee" } } };
  await user.upload(input, new File([JSON.stringify(backup)], "b.json", { type: "application/json" }));
  expect(await screen.findByDisplayValue("Sam Lee")).toBeInTheDocument();
  expect(switcher()).toHaveAccessibleName(/imported/i);
  expect(JSON.parse(localStorage.getItem("resumes:index")).items).toHaveLength(2);

  // A JSON Resume file from another builder opens the same way.
  const jsonResume = { basics: { name: "Ana Costa", label: "Data Engineer" }, work: [{ name: "Fieldwise", position: "Data Engineer", startDate: "2021-03" }] };
  await user.click(switcher());
  await user.upload(screen.getByLabelText("Open a resume backup file"), new File([JSON.stringify(jsonResume)], "resume.json", { type: "application/json" }));
  expect(await screen.findByDisplayValue("Ana Costa")).toBeInTheDocument();
  expect(switcher()).toHaveAccessibleName(/ana costa \(imported\)/i);
  expect(JSON.parse(localStorage.getItem("resumes:index")).items).toHaveLength(3);
});

test("a PDF printed by the engine opens as its resume; other PDFs explain themselves", async () => {
  const { PDFDocument } = await import("pdf-lib");
  const make = async (attach) => {
    const doc = await PDFDocument.create();
    doc.addPage();
    if (attach) await doc.attach(btoa(attach), "shortlist-resume.json", { mimeType: "application/json", afRelationship: "Source" });
    return doc.save();
  };
  const user = userEvent.setup();
  render(<App />);
  await user.click(switcher());
  const input = screen.getByLabelText("Open a resume backup file");
  await user.upload(input, new File([await make()], "browser.pdf", { type: "application/pdf" }));
  expect(await screen.findByRole("alert", { hidden: true })).toHaveTextContent(/no Shortlist resume data/);

  const backup = { format: "shortlist", version: 1, name: "From PDF", resume: { info: { name: "Rae Park" } } };
  await user.upload(input, new File([await make(JSON.stringify(backup))], "cv.pdf", { type: "application/pdf" }));
  expect(await screen.findByDisplayValue("Rae Park")).toBeInTheDocument();
  expect(switcher()).toHaveAccessibleName(/from pdf/i);
});

test("a resume can be saved as a JSON Resume file", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.type(screen.getByLabelText("Name"), "Jane Doe");
  let blob;
  URL.createObjectURL = vi.fn((b) => ((blob = b), "blob:x"));
  URL.revokeObjectURL = vi.fn();
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  await user.click(switcher());
  await user.click(screen.getByRole("button", { name: "Save as JSON Resume", hidden: true }));
  expect(click).toHaveBeenCalled();
  expect(JSON.parse(await blob.text()).basics.name).toBe("Jane Doe");
  click.mockRestore();
});

test("a resume can be saved as Word or plain text, and copied as text", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.type(screen.getByLabelText("Name"), "Jane Doe");
  const blobs = [];
  URL.createObjectURL = vi.fn((b) => (blobs.push(b), "blob:x"));
  URL.revokeObjectURL = vi.fn();
  const names = [];
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function () {
    names.push(this.download);
  });

  await user.click(switcher());
  await user.click(screen.getByRole("button", { name: "Save as text", hidden: true }));
  expect(names.at(-1)).toBe("jane-doe.txt");
  expect(await blobs.at(-1).text()).toMatch(/^Jane Doe\n/);

  await user.click(switcher());
  await user.click(screen.getByRole("button", { name: "Save as Word", hidden: true }));
  await vi.waitFor(() => expect(names.at(-1)).toBe("jane-doe.docx"));
  expect(blobs.at(-1).type).toMatch(/wordprocessingml/);

  const writeText = vi.fn(() => Promise.resolve());
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  await user.click(switcher());
  await user.click(screen.getByRole("button", { name: "Copy as plain text", hidden: true }));
  expect(writeText).toHaveBeenCalledWith(expect.stringMatching(/^Jane Doe\n/));
  expect(await screen.findByText("Copied", { exact: false })).toBeInTheDocument();
  click.mockRestore();
});

test("the cover letter reuses the resume's name and prints its own body", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.type(screen.getByLabelText("Name"), "Jane Doe");
  await user.type(screen.getByLabelText("Email"), "jane@example.com");
  await user.click(screen.getByRole("button", { name: "Cover letter" }));
  expect(screen.getByText(/your cover letter starts here/i)).toBeInTheDocument();
  expect(printButton()).toBeDisabled();

  await user.type(screen.getByLabelText("Company"), "Acme Inc.");
  fireEvent.change(screen.getByLabelText("Body"), { target: { value: "First **para**.\n\nSecond para." } });
  const sheet = within(preview());
  expect(preview()).toHaveClass("letter");
  expect(sheet.getByRole("heading", { name: "Jane Doe" })).toBeInTheDocument();
  expect(sheet.getByText("jane@example.com")).toBeInTheDocument();
  expect(sheet.getByText("Acme Inc.")).toBeInTheDocument();
  // Defaults fill in the greeting and sign-off; the name signs it.
  expect(sheet.getByText("Dear Hiring Manager,")).toBeInTheDocument();
  expect(sheet.getByText("Kind regards,")).toBeInTheDocument();
  expect(preview().querySelectorAll(".l-para")).toHaveLength(2);
  expect(sheet.getByText("para").tagName).toBe("STRONG");
  expect(printButton()).toBeEnabled();
  expect(JSON.parse(localStorage.getItem("resume:v2")).letter.company).toBe("Acme Inc.");

  // Back to the resume: its editor and page return untouched.
  await user.click(screen.getByRole("button", { name: "Resume" }));
  expect(tab(/^profile/i)).toBeInTheDocument();
  expect(preview()).not.toHaveClass("letter");
});

test("applications are tracked with status, filtered, saved and linked to a resume", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.type(screen.getByLabelText("Name"), "Jane Doe");
  await user.click(screen.getByRole("button", { name: "Applications" }));
  expect(screen.getByText(/no applications yet/i)).toBeInTheDocument();
  expect(printButton()).toBeDisabled();

  await user.click(screen.getByRole("button", { name: /add application/i }));
  await user.type(screen.getByLabelText("Company"), "Acme");
  await user.type(screen.getByLabelText("Role"), "Engineer");
  await user.selectOptions(screen.getByLabelText("Status"), "interview");
  // The resume that's open is preselected as the one sent.
  expect(screen.getByLabelText("Resume sent")).toHaveDisplayValue("Jane Doe");
  expect(screen.getByRole("listitem", { name: "Engineer at Acme" })).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: /add application/i }));
  await user.type(screen.getAllByLabelText("Company")[0], "Globex");

  await user.click(screen.getByRole("button", { name: /^interview/i }));
  expect(screen.getAllByRole("listitem")).toHaveLength(1);
  await user.click(screen.getByRole("button", { name: /^wishlist/i }));
  expect(screen.getByRole("listitem", { name: "Globex" })).toBeInTheDocument();

  const saved = JSON.parse(localStorage.getItem("jobs:v1"));
  expect(saved.map((j) => [j.company, j.status])).toEqual([["Globex", "wishlist"], ["Acme", "interview"]]);
  expect(saved[1].resume).toBe("main");

  // Removing asks nothing; the toast offers Undo, and focus moves to the next card.
  const confirm = vi.spyOn(window, "confirm");
  await user.click(screen.getByRole("button", { name: "Remove Globex" }));
  expect(confirm).not.toHaveBeenCalled();
  expect(JSON.parse(localStorage.getItem("jobs:v1"))).toHaveLength(1);
  expect(screen.getByText("Application removed")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Undo" }));
  expect(JSON.parse(localStorage.getItem("jobs:v1")).map((j) => j.company)).toEqual(["Globex", "Acme"]);
});

test("applications keep interviews, contacts and a follow-up date, and show what's due", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 15, 12));
  localStorage.setItem(
    "jobs:v1",
    JSON.stringify([
      { id: "a", status: "applied", company: "Later", followUp: "2026-12-30" },
      { id: "b", status: "applied", company: "Old", role: "Dev" },
      { id: "c", status: "interview", company: "Due", followUp: "2026-12-14" },
    ])
  );
  const user = userEvent.setup();
  render(<App />);
  await user.click(screen.getByRole("button", { name: "Applications" }));
  // Old jobs:v1 data loads as it was.
  expect(screen.getByRole("listitem", { name: "Dev at Old" })).toBeInTheDocument();
  const due = screen.getByRole("listitem", { name: "Due" });
  expect(within(due).getByText("Follow up due")).toBeInTheDocument();
  expect(within(screen.getByRole("listitem", { name: "Later" })).queryByText("Follow up due")).toBeNull();

  await user.click(screen.getByRole("button", { name: /^follow up due/i }));
  expect(screen.getAllByRole("listitem", { name: /./ }).map((li) => li.getAttribute("aria-label"))).toEqual(["Due"]);
  await user.click(screen.getByRole("button", { name: /^all/i }));
  await user.selectOptions(screen.getByLabelText("Sort"), "followUp");
  expect(screen.getAllByRole("listitem", { name: /./ }).map((li) => li.getAttribute("aria-label"))).toEqual(["Due", "Later", "Dev at Old"]);

  const old = screen.getByRole("listitem", { name: "Dev at Old" });
  fireEvent.change(within(old).getByLabelText("Follow up on"), { target: { value: "2026-12-10" } });
  expect(within(old).getByText("Follow up due")).toBeInTheDocument();

  await user.click(within(old).getByRole("button", { name: "Add interview" }));
  fireEvent.change(within(old).getByLabelText("Interview date and time"), { target: { value: "2026-12-18T14:30" } });
  await user.selectOptions(within(old).getByLabelText("Interview type"), "video");
  await user.type(within(old).getByLabelText("Interview notes"), "With Sam");
  await user.click(within(old).getByRole("button", { name: "Add contact" }));
  await user.type(within(old).getByLabelText("Contact name"), "Sam Lee");
  await user.type(within(old).getByLabelText("Contact role"), "Recruiter");
  await user.type(within(old).getByLabelText("Email or link"), "sam@example.com");

  let saved = JSON.parse(localStorage.getItem("jobs:v1")).find((j) => j.id === "b");
  expect(saved.followUp).toBe("2026-12-10");
  expect(saved.interviews).toEqual([expect.objectContaining({ when: "2026-12-18T14:30", kind: "video", notes: "With Sam" })]);
  expect(saved.contacts).toEqual([expect.objectContaining({ name: "Sam Lee", role: "Recruiter", contact: "sam@example.com" })]);

  // Removing an interview asks nothing; Undo brings it back.
  await user.click(within(old).getByRole("button", { name: "Remove interview" }));
  expect(screen.getByText("Interview removed")).toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem("jobs:v1")).find((j) => j.id === "b").interviews).toEqual([]);
  await user.click(screen.getByRole("button", { name: "Undo" }));
  saved = JSON.parse(localStorage.getItem("jobs:v1")).find((j) => j.id === "b");
  expect(saved.interviews).toHaveLength(1);
  await user.click(within(old).getByRole("button", { name: "Remove contact Sam Lee" }));
  expect(screen.getByText("Contact removed")).toBeInTheDocument();
  vi.useRealTimers();
});

test("a deleted resume comes back with Undo, and deleting the only one really starts blank", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.type(screen.getByLabelText("Name"), "Jane");
  vi.spyOn(window, "confirm").mockReturnValue(true);
  await user.click(switcher());
  await user.click(screen.getByRole("button", { name: "Delete", hidden: true }));
  expect(screen.getByLabelText("Name")).toHaveValue("");
  expect(screen.getByText("Resume deleted")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Undo" }));
  expect(screen.getByLabelText("Name")).toHaveValue("Jane");
  expect(JSON.parse(localStorage.getItem("resume:v2")).info.name).toBe("Jane");

  await user.click(switcher());
  await user.click(screen.getByRole("button", { name: "New", hidden: true }));
  await user.type(screen.getByLabelText("Name"), "Second");
  await user.click(switcher());
  await user.click(screen.getByRole("button", { name: "Delete", hidden: true }));
  expect(screen.getByLabelText("Name")).toHaveValue("Jane");
  await user.click(screen.getByRole("button", { name: "Undo" }));
  expect(screen.getByLabelText("Name")).toHaveValue("Second");
  expect(JSON.parse(localStorage.getItem("resumes:index")).items).toHaveLength(2);
});

test("a pasted job ad shows which of its terms the resume has and lacks", async () => {
  localStorage.setItem("resume:v2", JSON.stringify({ info: { name: "Jane Doe" }, skills: ["Python", "Kafka"], experience: [{ postname: "Engineer", company: "Acme", expdesc: "Built pipelines on AWS" }] }));
  const user = userEvent.setup();
  render(<App />);
  await user.click(screen.getByRole("button", { name: "Applications" }));
  await user.click(screen.getByRole("button", { name: /add application/i }));
  await user.click(screen.getByText("Ad text", { selector: "summary" }));
  const ad = "We build pipelines. You will use Python, Kafka, Airflow and Snowflake on AWS every day.";
  fireEvent.change(screen.getByLabelText("Job ad text"), { target: { value: ad } });
  const match = screen.getByRole("group", { name: "Keyword match" });
  expect(within(match).getByRole("status")).toHaveTextContent("3 of 5 terms from the ad are in this resume.");
  const [missing, present] = within(match).getAllByRole("list");
  expect(within(missing).getAllByRole("listitem").map((li) => li.textContent).sort()).toEqual(["Airflow", "Snowflake"]);
  expect(within(present).getAllByRole("listitem").map((li) => li.textContent).sort()).toEqual(["AWS", "Kafka", "Python"]);
  expect(JSON.parse(localStorage.getItem("jobs:v1"))[0].ad).toBe(ad);
});

test("applications files from the plugin open, add only what's new, and keep the file name of the resume sent", async () => {
  const user = userEvent.setup({ applyAccept: false });
  render(<App />);
  await user.click(screen.getByRole("button", { name: "Applications" }));
  expect(screen.getByRole("button", { name: "Save file" })).toBeDisabled();

  const file = {
    format: "shortlist-applications",
    version: 1,
    applications: [{ id: "k3j9x2ab", status: "applied", company: "Acme", role: "PM", resume: "resume.acme.json" }],
  };
  const input = screen.getByLabelText("Open an applications file");
  await user.upload(input, new File([JSON.stringify(file)], "applications.json", { type: "application/json" }));
  expect(screen.getByText("Added 1 application.")).toHaveAttribute("role", "status");
  expect(screen.getByRole("listitem", { name: "PM at Acme" })).toBeInTheDocument();
  expect(screen.getByLabelText("Resume sent")).toHaveDisplayValue("resume.acme.json");

  await user.upload(input, new File([JSON.stringify(file)], "applications.json", { type: "application/json" }));
  expect(screen.getByText(/^Nothing new to add. 1 application was already here/)).toHaveAttribute("role", "status");
  expect(screen.getAllByRole("listitem")).toHaveLength(1);

  await user.upload(input, new File(["{"], "x.json", { type: "application/json" }));
  expect(screen.getByRole("alert")).toHaveTextContent("isn't valid JSON");
  expect(JSON.parse(localStorage.getItem("jobs:v1"))[0].resume).toBe("resume.acme.json");
});

test("the page language translates headings and 'Present' but not what was typed", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(tab(/^experience/i));
  await user.type(screen.getByLabelText("Job title"), "Ingenieurin");
  await user.type(screen.getByLabelText("From"), "2021");
  await user.click(screen.getByRole("checkbox", { name: "Present" }));
  await user.selectOptions(screen.getByLabelText("Page language"), "de");
  const sheet = within(preview());
  expect(preview()).toHaveAttribute("lang", "de");
  expect(sheet.getByRole("heading", { name: "Berufserfahrung" })).toBeInTheDocument();
  expect(sheet.getByText("2021 – heute")).toBeInTheDocument();
  expect(sheet.getByText("Ingenieurin")).toBeInTheDocument();
  // The stored value stays "Present", so switching back is lossless.
  expect(JSON.parse(localStorage.getItem("resume:v2")).experience[0].to).toBe("Present");

  await user.click(screen.getByRole("button", { name: "Cover letter" }));
  fireEvent.change(screen.getByLabelText("Body"), { target: { value: "Hallo." } });
  expect(within(preview()).getByText("Sehr geehrte Damen und Herren,")).toBeInTheDocument();
  expect(within(preview()).getByText("Mit freundlichen Grüßen")).toBeInTheDocument();
});

test("prose is spellchecked, links aren't, and the summary counts its words", async () => {
  const user = userEvent.setup();
  render(<App />);
  expect(screen.getByLabelText("Summary")).toHaveAttribute("spellcheck", "true");
  expect(screen.getByLabelText("Headline")).toHaveAttribute("spellcheck", "true");
  expect(screen.getByLabelText("Email")).toHaveAttribute("spellcheck", "false");
  expect(screen.getByText("0 words · aim for 30–80")).toBeInTheDocument();
  await user.type(screen.getByLabelText("Summary"), "Engineer who ships calm software.");
  expect(screen.getByText("5 words · aim for 30–80")).toHaveClass("is-short");
});

test("the scrollable preview pane can be reached with the keyboard", () => {
  render(<App />);
  const pane = screen.getByRole("region", { name: "Resume preview", hidden: true });
  expect(pane).toHaveAttribute("tabindex", "0");
});

test("links with unsafe schemes in a loaded resume never become hrefs", () => {
  localStorage.setItem(
    "resume:v2",
    JSON.stringify({
      info: { name: "Ana", github: "javascript:alert(1)", linkedin: " java\nscript:alert(2)", portfolio: "data:text/html,x" },
      projects: [{ name: "P", link: "javascript:alert(3)" }, { name: "Q", link: "example.com/q" }],
    })
  );
  render(<App />);
  const hrefs = [...preview().querySelectorAll("a")].map((a) => a.getAttribute("href") ?? "");
  expect(hrefs.filter((h) => /script|data:/i.test(h))).toEqual([]);
  expect(hrefs).toContain("https://example.com/q");
});

test("an experience can list an earlier role at the same company", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(tab("Experience"));
  await user.type(screen.getByLabelText("Job title"), "Senior Engineer");
  await user.type(screen.getByLabelText("Company"), "Acme");
  await user.click(screen.getByRole("button", { name: "Add an earlier role at this company" }));
  const role = screen.getByRole("group", { name: "Earlier role 1 at this company" });
  // Focus goes to the new role's first field.
  expect(within(role).getByLabelText("Job title")).toHaveFocus();
  await user.keyboard("Engineer");
  await user.type(within(role).getByLabelText("What you did"), "Built it");
  // Each role prints with the company, so a parser ties it to the employer.
  const articles = preview().querySelectorAll(".r-items > article");
  expect([...articles].map((a) => a.querySelector(".r-item-title").textContent)).toEqual(["Senior Engineer", "Engineer"]);
  expect(articles[1]).toHaveClass("r-earlier");
  expect(articles[1].querySelector(".r-org").textContent).toBe("Acme");
  expect(within(articles[1]).getByText("Built it")).toBeInTheDocument();
  await user.click(within(role).getByRole("button", { name: "Remove earlier role 1" }));
  expect(screen.queryByRole("group", { name: /Earlier role/ })).not.toBeInTheDocument();
  expect(preview().querySelectorAll(".r-items > article")).toHaveLength(1);
  expect(screen.getByRole("button", { name: "Add an earlier role at this company" })).toHaveFocus();
});

test("the headline under the name keeps its own style, not an earlier role's", () => {
  localStorage.setItem("resume:v2", JSON.stringify({ info: { name: "Ana", subtitle: "Data Engineer" } }));
  render(<App />);
  const headline = within(preview().querySelector("header")).getByText("Data Engineer");
  expect(headline).toHaveClass("r-role");
  expect(headline).not.toHaveClass("r-earlier");
});

test("a template is chosen separately from the mode and stays when the mode changes", async () => {
  const user = userEvent.setup();
  // A resume saved before audience templates says "auto": it still prints what its mode always printed.
  localStorage.setItem("resume:v2", JSON.stringify({ theme: { template: "auto" } }));
  render(<App />);
  await user.type(screen.getByLabelText("Name"), "Jane");
  // Professional prints the label rail by default.
  expect(preview()).toHaveClass("resume--rail");
  await user.click(screen.getByRole("button", { name: /Label rail.*Change template/ }));
  const gallery = screen.getByRole("dialog", { name: "Choose a template" });
  // After the style ideas, the mode's recommended templates come first, each previewed with this resume.
  const groups = within(within(gallery).getByRole("radiogroup", { name: "Template" })).getAllByRole("region");
  expect(within(groups[0]).getByRole("heading")).toHaveTextContent("Recommended for Professional");
  expect(within(groups[0]).getByRole("radio", { name: /^Label rail/ })).toBeChecked();
  expect(gallery.querySelectorAll(".tpl-thumb .resume")[0]).toHaveTextContent("Jane");
  await user.click(within(gallery).getByRole("radio", { name: /^Two columns/ }));
  expect(preview()).toHaveClass("resume--columns");
  expect(preview()).toHaveAttribute("data-layout", "two-column");
  // The filter keeps only the two-column templates.
  await user.click(within(gallery).getByRole("radio", { name: "Side column" }));
  expect(within(gallery).queryByRole("radio", { name: /^Label rail/ })).not.toBeInTheDocument();
  await user.click(within(gallery).getByRole("button", { name: "Done" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  await user.click(screen.getByRole("radio", { name: "Student" }));
  expect(preview()).toHaveClass("resume--columns");
  expect(JSON.parse(localStorage.getItem("resume:v2")).theme.template).toBe("columns");
  // Following the mode again gives the student's own look.
  await user.click(screen.getByRole("button", { name: /Two columns.*Change template/ }));
  await user.click(screen.getByRole("checkbox", { name: /^Follow the mode/ }));
  expect(preview()).toHaveClass("resume--card");
  expect(within(screen.getByRole("dialog")).getByRole("radio", { name: /^Soft card/ })).toBeChecked();
});

test("the gallery's many looks can be searched and filtered, and a world prints on its layout", async () => {
  const user = userEvent.setup();
  // A resume saved before audience templates says "auto": it still prints what its mode always printed.
  localStorage.setItem("resume:v2", JSON.stringify({ theme: { template: "auto" } }));
  render(<App />);
  await user.type(screen.getByLabelText("Name"), "Jane");
  await user.click(screen.getByRole("button", { name: /Label rail.*Change template/ }));
  const gallery = screen.getByRole("dialog", { name: "Choose a template" });
  // Every layout has its own group of worlds.
  const headings = within(within(gallery).getByRole("radiogroup", { name: "Template" })).getAllByRole("heading").map((h) => h.textContent);
  expect(headings).toEqual(expect.arrayContaining(["Recommended for Professional", "Timetable", "Wall label", "Sidebar"]));
  await user.type(within(gallery).getByRole("searchbox", { name: "Search looks" }), "ferry");
  const found = within(gallery).getAllByRole("radio", { name: /Ferry/ }).map((r) => r.closest(".tpl-card").querySelector(".tpl-card-name").textContent);
  expect(found).toEqual(["Ferry timetable", "Ferry ticket"]);
  expect(within(gallery).getByRole("status")).toHaveTextContent("2 looks");
  await user.click(within(gallery).getByRole("radio", { name: /^Ferry timetable/ }));
  expect(preview()).toHaveClass("resume--timetable");
  expect(preview().style.getPropertyValue("--r-primary")).toBe("#0b3d5c");
  // A search that matches nothing says so and can show everything again.
  await user.type(within(gallery).getByRole("searchbox", { name: "Search looks" }), "zzz");
  expect(within(gallery).getByRole("status")).toHaveTextContent("No looks match");
  await user.click(within(gallery).getByRole("button", { name: "Show all looks" }));
  expect(within(gallery).getByRole("searchbox", { name: "Search looks" })).toHaveValue("");
  // The font filter keeps serif looks only.
  await user.click(within(gallery).getByRole("radio", { name: "Serif" }));
  expect(within(gallery).getByRole("radio", { name: /^Wine label/ })).toBeInTheDocument();
  expect(within(gallery).queryByRole("radio", { name: /^Ferry timetable/ })).not.toBeInTheDocument();
});

test("each template wears its own look, and your changes stay with the template you made them in", async () => {
  const user = userEvent.setup();
  // A resume saved before audience templates says "auto": it still prints what its mode always printed.
  localStorage.setItem("resume:v2", JSON.stringify({ theme: { template: "auto" } }));
  render(<App />);
  await user.type(screen.getByLabelText("Name"), "Jane");
  const pick = async (from, to) => {
    await user.click(screen.getByRole("button", { name: new RegExp(`${from}.*Change template`) }));
    await user.click(within(screen.getByRole("dialog")).getByRole("radio", { name: new RegExp(`^${to}`) }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Done" }));
  };
  await pick("Label rail", "Classic");
  expect(preview().style.fontFamily).toMatch(/Source Serif/);
  expect(screen.queryByRole("button", { name: /Reset to Classic/, hidden: true })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("radio", { name: /Georgia/, hidden: true }));
  expect(preview().style.fontFamily).toMatch(/Georgia/);
  expect(screen.getByText(/You changed the font/, { hidden: true })).toBeInTheDocument();
  // Another template brings its own look; coming back brings your change back.
  await pick("Classic", "Label rail");
  expect(preview().style.fontFamily).toMatch(/Instrument Sans/);
  await pick("Label rail", "Classic");
  expect(preview().style.fontFamily).toMatch(/Georgia/);
  fireEvent.click(screen.getByRole("button", { name: /Reset to Classic/, hidden: true }));
  expect(preview().style.fontFamily).toMatch(/Source Serif/);
});

test("style ideas deal a hand, re-roll it, steer it, and apply a card with a change", async () => {
  const user = userEvent.setup();
  window.history.replaceState(null, "", "/?seed=calm-harbour-12");
  render(<App />);
  await user.type(screen.getByLabelText("Name"), "Jane");
  await user.click(screen.getByRole("button", { name: /Change template/ }));
  const gallery = screen.getByRole("dialog", { name: "Choose a template" });
  const ideas = within(gallery).getByRole("region", { name: "Style ideas" });
  // The seed is dealt from the address, then kept out of sight.
  expect(within(ideas).queryByLabelText("Seed")).toBeNull();
  expect(ideas).not.toHaveTextContent(/seed/i);
  expect(window.location.search).toBe("");
  const cards = () => within(ideas).getAllByRole("article");
  const names = () => cards().map((c) => c.querySelector(".tpl-card-name").textContent);
  const first = names();
  expect(first).toHaveLength(5);
  expect(first.at(-1)).toBe("The usual");
  expect(cards()[1]).toHaveTextContent("Shortlist's pick");
  for (const c of cards()) expect(c.querySelector(".tpl-idea-risk").textContent).toMatch(/\.$/);

  // A re-roll repeats nothing shown but the usual.
  await user.click(within(ideas).getByRole("button", { name: "Deal again" }));
  const second = names();
  for (const n of second.slice(0, 4)) expect(first.slice(0, 4)).not.toContain(n);

  // A steer keeps the next hand to serif type.
  await user.type(within(ideas).getByLabelText("Steer the next hand"), "serif");
  await user.click(within(ideas).getByRole("button", { name: "Safer" }));
  for (const c of cards().slice(0, 4)) expect(c.querySelector(".tpl-thumb .resume").textContent).toBeTruthy();
  const serifs = /Source Serif|Georgia|Plex Serif|Literata|Garamond/;
  for (const c of cards().slice(0, 4)) {
    const r = c.querySelector(".tpl-thumb .resume");
    expect(`${r.style.fontFamily} ${r.style.getPropertyValue("--r-head")}`).toMatch(serifs);
  }
  // After two re-rolls the hand asks what's missing.
  expect(within(ideas).getByRole("status")).toHaveTextContent(/missing/);

  // Take the first card with a change.
  const card = cards()[0];
  await user.click(within(card).getByRole("button", { name: "Change it first" }));
  await user.type(within(card).getByLabelText("Change it"), "darker");
  const font = card.querySelector(".tpl-thumb .resume").style.fontFamily;
  await user.click(within(card).getByRole("button", { name: "Use with this change" }));
  expect(preview().style.fontFamily).toBe(font);
  await user.click(within(gallery).getByRole("button", { name: "Done" }));
  expect(screen.getByText(/You changed the/, { hidden: true })).toBeInTheDocument();
});

test("an empty resume previews each template with the mode's example", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(screen.getByRole("button", { name: /Change template/ }));
  const gallery = screen.getByRole("dialog", { name: "Choose a template" });
  expect(gallery).toHaveTextContent("Shown with an example resume");
  expect(gallery.querySelector(".tpl-thumb .resume")).toHaveTextContent("Maya Okafor");
  // Nothing was written into the person's own resume.
  expect(preview()).not.toHaveTextContent("Maya Okafor");
});

test("the paper size changes the sheet, its facts and the saved theme", () => {
  localStorage.setItem("resume:v2", JSON.stringify({ info: { name: "Jane" } })); // a saved resume: A4
  render(<App />);
  expect(screen.getByText("A4, 210 × 297 mm")).toBeInTheDocument();
  expect(document.querySelector(".sheet")).toHaveAttribute("data-paper", "a4");
  fireEvent.click(screen.getByRole("radio", { name: "US Letter", hidden: true }));
  expect(screen.getByText("US Letter, 8.5 × 11 in")).toBeInTheDocument();
  expect(document.querySelector(".sheet")).toHaveAttribute("data-paper", "letter");
  expect(document.querySelector(".sheet").style.getPropertyValue("--page-w")).toBe("816px");
  expect(JSON.parse(localStorage.getItem("resume:v2")).theme.paper).toBe("letter");
});
