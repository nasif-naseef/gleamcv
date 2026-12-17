import { normalizeResume } from "../../resume/model";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mount, seed } from "../testing";

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});
afterEach(() => vi.restoreAllMocks());

const saved = () => JSON.parse(localStorage.getItem("resume:v2"));
const heading = (name) => screen.findByRole("heading", { name });
const base = (extra = {}) => ({ mode: "professional", info: { name: "Sam" }, ...extra });
const copyTo = (fn) => Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: fn } });

describe("About you", () => {
  it("asks one question, then the fields in order, and saves what is typed", async () => {
    const user = userEvent.setup();
    mount({ initial: { view: "write/about" } });
    await heading("First, who are you?");
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    const labels = [...document.querySelectorAll(".view label.field-label")].map((l) => l.textContent);
    expect(labels).toEqual(["Your name", "What do you do?", "Summary", "Email", "Phone", "Where are you based?", "GitHub", "LinkedIn", "Website"]);
    await user.type(screen.getByLabelText("Your name"), "Sam Lee");
    await user.type(screen.getByLabelText("What do you do?"), "Nurse");
    await user.type(screen.getByLabelText("Website"), "sam.dev");
    expect(saved().info).toMatchObject({ name: "Sam Lee", subtitle: "Nurse", portfolio: "sam.dev" });
    expect(document.querySelector(".resume h1").textContent).toBe("Sam Lee");
  });

  it("has a photo button with a note, and a photo can be removed", async () => {
    seed(base({ info: { name: "Sam", photourl: "data:image/jpeg;base64,/9j/4AAQSkZJRg==" } }));
    const user = userEvent.setup();
    mount({ initial: { view: "write/about" } });
    await heading("First, who are you?");
    expect(screen.getByRole("button", { name: "Change photo" })).toBeInTheDocument();
    expect(document.querySelector(".photo .field-hint").textContent).toMatch(/Cropped to a square/);
    await user.click(screen.getByRole("button", { name: "Remove photo" }));
    expect(saved().info.photourl).toBe("");
    expect(screen.getByRole("button", { name: "Add a photo" })).toBeInTheDocument();
  });

  it("hides and shows the photo with a switch that only appears when there is a photo", async () => {
    seed(base({ info: { name: "Sam", photourl: "data:image/jpeg;base64,/9j/4AAQSkZJRg==" }, theme: { photo: "round" } }));
    const user = userEvent.setup();
    mount({ initial: { view: "write/about" } });
    await heading("First, who are you?");
    const on = screen.getByRole("switch", { name: "Show photo" });
    expect(on).toHaveAttribute("aria-checked", "true");
    expect(document.querySelector(".resume .r-photo")).toBeInTheDocument();
    await user.click(on);
    expect(saved().theme.photo).toBe("hidden");
    expect(saved().info.photourl).toContain("data:image");
    expect(document.querySelector(".resume .r-photo")).toBeNull();
    await user.click(screen.getByRole("switch", { name: "Show photo" }));
    expect(saved().theme.photo).toBe("auto");
    await user.click(screen.getByRole("button", { name: "Remove photo" }));
    expect(screen.queryByRole("switch", { name: "Show photo" })).toBeNull();
  });

  it("copies a summary prompt that holds only the summary and says use only the facts given", async () => {
    seed(base({ info: { name: "Sam Secret", subtitle: "Nurse", userdesc: "Ten years on a ward.", email: "sam@private.test" } }));
    const user = userEvent.setup();
    const write = vi.fn().mockResolvedValue();
    mount({ initial: { view: "write/about" } });
    await heading("First, who are you?");
    copyTo(write);
    await user.click(screen.getByRole("button", { name: "Ask your AI about this" }));
    await waitFor(() => expect(write).toHaveBeenCalled());
    const text = write.mock.calls[0][0];
    expect(text).toContain("Ten years on a ward.");
    expect(text).toMatch(/Use only facts I give you/);
    expect(text).not.toContain("Sam Secret");
    expect(text).not.toContain("private.test");
    await screen.findByText(/^Copied\./);
    expect(document.querySelector(".ask-note").textContent).toMatch(/Copied.*only this part.*only the facts you give/);
  });

  it("offers two examples to read, with nothing that inserts them", async () => {
    mount({ initial: { view: "write/about" } });
    await heading("First, who are you?");
    const box = document.querySelector(".examples");
    expect(box.querySelectorAll("li")).toHaveLength(2);
    expect(within(box).queryAllByRole("button")).toHaveLength(0);
  });
});

describe("Skills", () => {
  it("adds with Enter, splits commas, and moves focus to a neighbour when one is removed", async () => {
    const user = userEvent.setup();
    mount({ initial: { view: "write/skills" } });
    await heading("What are you good at?");
    const box = screen.getByLabelText("Add a skill");
    await user.type(box, "SQL, Roadmapping{Enter}");
    await user.type(box, "Payments{Enter}");
    expect(saved().skills).toEqual(["SQL", "Roadmapping", "Payments"]);
    expect(box).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Remove Roadmapping" }));
    expect(saved().skills).toEqual(["SQL", "Payments"]);
    expect(screen.getByRole("button", { name: "Remove Payments" })).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Remove Payments" }));
    expect(screen.getByRole("button", { name: "Remove SQL" })).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Remove SQL" }));
    expect(box).toHaveFocus();
  });
});

describe("Education and projects", () => {
  it("tells you when a school has no name and what it prints under", async () => {
    seed(base({ education: [{ school: "", course: "BSc Economics", from: "", to: "", ach: "" }] }));
    mount({ initial: { view: "write/education" } });
    await heading("Where did you study?");
    expect(screen.getByText(/Add a school name\. Until then this prints under "BSc Economics"/)).toBeInTheDocument();
  });

  it("writes Projects for a student in a place of their own, with the question worded for them", async () => {
    seed(base({ mode: "student" }));
    const user = userEvent.setup();
    mount({ initial: { view: "write/projects" } });
    await heading("What have you made?");
    await user.type(screen.getByLabelText("Project name"), "Bike map");
    await user.type(screen.getByLabelText("Made with"), "Python");
    expect(saved().projects[0]).toMatchObject({ name: "Bike map", tech: "Python" });
    expect(document.querySelector(".resume").textContent).toContain("Bike map");
    expect(within(screen.getByRole("navigation", { name: "Sections" })).getByRole("button", { name: "Skills" })).toBeInTheDocument();
  });

  it("says a job needs a title when it has only a company", async () => {
    seed(base({ experience: [{ postname: "", company: "Acme", from: "", to: "", expdesc: "Did things" }] }));
    mount({ initial: { view: "write/experience" } });
    await heading("Where have you made a difference?");
    expect(screen.getByText(/Add a job title\. Until then this prints under "Acme"/)).toBeInTheDocument();
  });
});

describe("More", () => {
  it("puts Add a section first, and a new section opens with focus in its first field", async () => {
    const user = userEvent.setup();
    mount({ initial: { view: "write/more" } });
    await heading("Anything to be proud of?");
    const blocks = [...document.querySelectorAll(".more-block .sub")].map((h) => h.textContent);
    expect(blocks).toEqual(["Add a section", "Your sections", "Order and hide", "Start on a new page", "What is this resume for?"]);
    await user.click(screen.getByRole("button", { name: "A section of your own" }));
    await waitFor(() => expect(screen.getByLabelText("Name of this section")).toHaveFocus());
    await user.type(screen.getByLabelText("Name of this section"), "Talks");
    expect(saved().custom[0].title).toBe("Talks");
    // Optional sections: added, then gone from the adders.
    await user.click(screen.getByRole("button", { name: "Languages" }));
    await waitFor(() => expect(screen.getByLabelText("Language")).toHaveFocus());
    expect(saved().sections.added).toContain("languages");
    expect(screen.queryByRole("button", { name: "Languages" })).toBeNull();
  });

  it("deletes a section of your own with undo, and focus does not fall to the page", async () => {
    const user = userEvent.setup();
    mount({ initial: { view: "write/more" } });
    await heading("Anything to be proud of?");
    await user.click(screen.getByRole("button", { name: "A section of your own" }));
    await user.type(await screen.findByLabelText("Name of this section"), "Talks");
    await user.click(screen.getByRole("button", { name: "Delete this section" }));
    await waitFor(() => expect(saved().custom).toHaveLength(0));
    expect(document.activeElement).not.toBe(document.body);
    await user.click(await screen.findByRole("button", { name: /undo/i }));
    await waitFor(() => expect(saved().custom).toHaveLength(1));
  });

  it("moves and hides sections, and keeps focus on a move button when one end is reached", async () => {
    seed(base({ experience: [{ postname: "Nurse", company: "NHS", from: "", to: "", expdesc: "" }] }));
    const user = userEvent.setup();
    mount({ initial: { view: "write/more" } });
    await heading("Anything to be proud of?");
    const up = () => screen.getByRole("button", { name: "Move Skills up" });
    await user.click(up());
    expect(saved().sections.order.indexOf("skills")).toBe(0);
    expect(screen.getByRole("button", { name: "Move Skills down" })).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Hide Skills on the page" }));
    expect(saved().sections.hidden).toContain("skills");
    expect(screen.getByRole("button", { name: "Show Skills on the page" })).toBeInTheDocument();
  });

  it("changes what the resume is for, and says nothing is removed", async () => {
    seed(base({ experience: [{ postname: "Nurse", company: "NHS", from: "", to: "", expdesc: "" }] }));
    const user = userEvent.setup();
    mount({ initial: { view: "write/more" } });
    await heading("Anything to be proud of?");
    await user.click(screen.getByRole("radio", { name: "A job in tech" }));
    expect(saved().mode).toBe("developer");
    expect(saved().experience[0].postname).toBe("Nurse");
    // Projects now has a place on the bar and has left More.
    expect(within(screen.getByRole("navigation", { name: "Sections" })).getByRole("button", { name: "Projects" })).toBeInTheDocument();
  });

  it("has projects inside More for everyone who has no place for them", async () => {
    const user = userEvent.setup();
    mount({ initial: { view: "write/more" } });
    await heading("Anything to be proud of?");
    await user.click(screen.getByRole("button", { name: /^Projects/ }));
    expect(screen.getByLabelText("Project name")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^Projects/ }));
  });
});

describe("a job nobody has started", () => {
  it("is not warned about when only its dates are set", async () => {
    seed(base({ mode: "student", experience: [{ postname: "", company: "", from: "", to: "Present", expdesc: "" }] }));
    mount({ initial: { view: "write/experience" } });
    const title = await screen.findByLabelText("Job title");
    expect(screen.queryByText(/no heading on the page/)).toBeNull();
    // The example in the box is one of this audience's, not a manager's.
    expect(title).toHaveAttribute("placeholder", "Barista and shift lead");
  });
});

describe("Ask your AI", () => {
  const show = async (app, props = { kind: "experience", data: { postname: "Engineer", company: "Acme", expdesc: "Secret words" } }) => {
    const { AppContext } = await import("../context");
    const { default: AskAi } = await import("./AskAi");
    const { render } = await import("@testing-library/react");
    const value = { resume: { mode: "professional" }, go: vi.fn(), ...app };
    const view = (v) => (
      <AppContext.Provider value={v}>
        <AskAi {...props} />
      </AppContext.Provider>
    );
    const { rerender } = render(view(value));
    return { app: value, update: (more) => rerender(view({ ...value, ...more })) };
  };

  it("tells a live session what is being asked and copies a message with its code, not the writing", async () => {
    const copied = vi.fn();
    copyTo(copied);
    const ask = vi.fn();
    const live = { status: "live", id: "abc123", ask, agent: 0 };
    const { update } = await show({ live, liveAvailable: true });
    fireEvent.click(screen.getByRole("button", { name: "Ask your AI about this" }));
    expect(ask).toHaveBeenCalledWith({ part: "experience", about: "one job in my Experience (Engineer, Acme)", want: expect.stringMatching(/one at a time.*Use only facts I give you/) });
    await screen.findByText(/Paste it into the AI chat you connected/);
    expect(copied.mock.calls[0][0]).toMatch(/one job in my Experience \(Engineer, Acme\)[\s\S]*session code: abc123/);
    expect(copied.mock.calls[0][0]).not.toContain("Secret words");
    update({ live: { ...live, agent: Date.now() + 1000 } });
    expect(screen.getByText(/Your AI opened this resume at/)).toBeInTheDocument();
  });

  it("offers both ways when no AI is connected, and takes the question along to Connect AI", async () => {
    const copied = vi.fn();
    copyTo(copied);
    const { app } = await show({ live: { status: "off" }, liveAvailable: true });
    fireEvent.click(screen.getByRole("button", { name: "Ask your AI about this" }));
    expect(copied).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Connect your AI" }));
    expect(app.go).toHaveBeenCalledWith("connect", { ask: expect.objectContaining({ part: "experience" }) });
    fireEvent.click(screen.getByRole("button", { name: "Copy a prompt" }));
    await screen.findByText(/^Copied\./);
    expect(copied.mock.calls[0][0]).toContain("Secret words");
  });

  it("leaves the contacts out when the whole resume is copied, and adds the ad for one job", async () => {
    const { promptFor, requestFor, ASK_KINDS } = await import("./askAi");
    const resume = normalizeResume({ info: { name: "Ada", email: "ada@private.test", contact: "555-0100", userdesc: "Ten years." }, experience: [{ postname: "Engineer", company: "Acme" }] });
    for (const text of [promptFor("resume", resume), promptFor("tailor", { role: "Lead", company: "Globex", ad: "Must know Rust", resume })]) {
      expect(text).toContain("Ten years.");
      expect(text).not.toMatch(/private\.test|555-0100/);
    }
    expect(promptFor("tailor", { role: "Lead", company: "Globex", ad: "Must know Rust", resume })).toContain("Must know Rust");
    // The server keeps only short asks (hosted/src/live.js): none of these may be cut.
    for (const kind of ASK_KINDS) {
      const { about, want } = requestFor(kind, {});
      expect(about.length).toBeLessThan(300);
      expect(want).toMatch(/ask me\.$/);
    }
  });
});

describe("formatting keys keep the undo history", () => {
  it("types the marks in with the browser's own typing when it can, so Ctrl+Z still works", async () => {
    seed(base({ info: { name: "Sam", userdesc: "Built the billing platform" } }));
    mount({ initial: { view: "write/about" } });
    await heading("First, who are you?");
    const calls = [];
    document.execCommand = (name, _ui, text) => {
      calls.push([name, text]);
      return true; // the browser would now fire an input event; nothing else may write the value
    };
    const area = screen.getByLabelText("Summary");
    area.focus();
    area.setSelectionRange(10, 17); // "billing"
    fireEvent.keyDown(area, { key: "b", ctrlKey: true });
    expect(calls).toEqual([["insertText", "**billing**"]]);
    expect(area).toHaveValue("Built the billing platform");
    delete document.execCommand;
  });
});

describe("Start on a new page", () => {
  it("is a switch for Skills in More, saved with the resume, and not offered for a side column", async () => {
    seed(base({ skills: ["Triage"] }));
    const user = userEvent.setup();
    mount({ initial: { view: "write/more" } });
    const sw = await screen.findByRole("switch", { name: "Start Skills on a new page" });
    expect(sw).toHaveAttribute("aria-checked", "false");
    await user.click(sw);
    expect(saved().sections.newPage).toEqual(["skills"]);
    expect(screen.getByRole("switch", { name: "Start Skills on a new page" })).toHaveAttribute("aria-checked", "true");
    await user.click(screen.getByRole("switch", { name: "Start Skills on a new page" }));
    expect(saved().sections.newPage).toEqual([]);
  });
});
