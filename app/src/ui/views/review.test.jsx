import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { consumeHandoff, keyFor, loadIndex } from "../../resume/library";
import { mount } from "../testing";

// Changes an AI made, as the person sees them: the list, keep and undo, and the marks on the writing screens.
beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const file = (name, bullets, extra = {}) =>
  JSON.stringify({ format: "shortlist", version: 1, name: "", resume: { info: { name }, experience: [{ company: "Ledgerline", postname: "Engineer", expdesc: bullets }], ...extra } });

// The command line's hand-off: the new resume, with the one before it beside it.
const handOff = (now, before) => consumeHandoff({ id: `h${Math.random()}`, text: now, before });
// The hand-off opens as a new resume, so the open one is read from the list.
const saved = () => JSON.parse(localStorage.getItem(keyFor(loadIndex().active)));
const changed = () => screen.queryAllByText("Changed by your AI");

describe("Changes to review", () => {
  const openChanged = async () => {
    handOff(file("Ada Lovelace", "Built the ledger\nCut costs 35%"), file("Ada Byron", "Built the ledger\nCut costs 20%"));
    mount({ initial: { view: "review" } });
    return screen.findByRole("region", { name: /to review/i });
  };

  it("lists what the agent changed", async () => {
    const panel = await openChanged();
    expect(within(panel).getByText("2 changes to review", { selector: "p" })).toBeInTheDocument();
    expect(within(panel).getByText("About you › name changed")).toBeInTheDocument();
    expect(within(panel).getByText("Experience › Ledgerline › bullet 2 changed")).toBeInTheDocument();
  });

  it("puts back one change only, and the toast brings it back", async () => {
    const user = userEvent.setup();
    const panel = await openChanged();
    await user.click(within(panel).getByRole("button", { name: "Undo: About you › name changed" }));
    await waitFor(() => expect(saved().info.name).toBe("Ada Byron"));
    expect(within(panel).queryByText("About you › name changed")).not.toBeInTheDocument();
    expect(within(panel).getByText("Experience › Ledgerline › bullet 2 changed")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Undo" }));
    await waitFor(() => expect(saved().info.name).toBe("Ada Lovelace"));
  });

  it("keeps one change, and the list stays until all are done", async () => {
    const user = userEvent.setup();
    const panel = await openChanged();
    await user.click(within(panel).getByRole("button", { name: "Keep: About you › name changed" }));
    expect(saved().info.name).toBe("Ada Lovelace");
    expect(await within(panel).findByText("1 change to review", { selector: "p" })).toBeInTheDocument();
  });

  it("puts back the earlier version with Undo all, and ends the review: the screen becomes Your changes", async () => {
    const user = userEvent.setup();
    const panel = await openChanged();
    await user.click(within(panel).getByRole("button", { name: "Undo all" }));
    await waitFor(() => expect(saved().info.name).toBe("Ada Byron"));
    const heading = await screen.findByRole("heading", { level: 1, name: "Your changes" });
    await waitFor(() => expect(heading).toHaveFocus());
    expect(screen.queryByRole("region", { name: /to review/i })).not.toBeInTheDocument();
    expect(screen.queryByText("Changes to review")).not.toBeInTheDocument();
  });

  it("leaves the agent's version with Keep all, and closes the list", async () => {
    const user = userEvent.setup();
    const panel = await openChanged();
    await user.click(within(panel).getByRole("button", { name: "Keep all" }));
    expect(saved().info.name).toBe("Ada Lovelace");
    expect(await screen.findByRole("heading", { level: 1, name: "Your changes" })).toBeInTheDocument();
    expect(await screen.findByText(/No changes yet/)).toBeInTheDocument();
  });

  it("lists the person's own changes under the AI's, and Undo takes back one of them", async () => {
    const before = { mode: "professional", info: { name: "Sam" }, skills: ["SQL"] };
    localStorage.setItem("resume:v2", JSON.stringify({ ...before, skills: ["SQL", "Excel"] }));
    localStorage.setItem("shortlist:review:main", JSON.stringify({ before, kept: [] }));
    const user = userEvent.setup();
    mount({ initial: { view: "write/about" } });
    await user.type(await screen.findByLabelText("Your name"), " Lee");
    await waitFor(() => expect(JSON.parse(localStorage.getItem("resume:v2")).info.name).toBe("Sam Lee"));
    // The review compares with the resume before the AI's edit, so the bar counts the typing too.
    await user.click(screen.getByRole("button", { name: "2 changes to review" }));
    const mine = await screen.findByRole("list", { name: "Your changes" });
    expect(within(mine).getAllByRole("listitem")).toHaveLength(1);
    expect(within(mine).getByText("Was: Sam")).toBeInTheDocument();
    await user.click(within(mine).getByRole("button", { name: "Undo your change: About you › name changed" }));
    await waitFor(() => expect(JSON.parse(localStorage.getItem("resume:v2")).info.name).toBe("Sam"));
    await waitFor(() => expect(screen.queryByRole("list", { name: "Your changes" })).toBeNull());
    // The AI's change is still there to review.
    expect(screen.getByText("Skills › Excel added")).toBeInTheDocument();
  });

  it("keeps the person's own changes after a reload, and Undo still takes one back", async () => {
    localStorage.setItem("resume:v2", JSON.stringify({ mode: "professional", info: { name: "Sam" }, skills: ["SQL"] }));
    const user = userEvent.setup();
    const first = mount({ initial: { view: "write/about" } });
    await user.type(await screen.findByLabelText("Your name"), " Lee");
    await waitFor(() => expect(JSON.parse(localStorage.getItem("resume:v2")).info.name).toBe("Sam Lee"));
    await waitFor(() => expect(localStorage.getItem("shortlist:log:main")).toContain("Sam Lee"));
    first.unmount();
    // The page loads again.
    mount({ initial: { view: "review" } });
    const mine = await screen.findByRole("list", { name: "Your changes" });
    expect(within(mine).getAllByRole("listitem")).toHaveLength(1);
    expect(within(mine).getByText("Was: Sam")).toBeInTheDocument();
    await user.click(within(mine).getByRole("button", { name: "Undo your change: About you › name changed" }));
    await waitFor(() => expect(JSON.parse(localStorage.getItem("resume:v2")).info.name).toBe("Sam"));
  });

  it("shows no review for a hand-off that has no earlier version, only Your changes", async () => {
    handOff(file("Ada", "x"));
    mount({ initial: { view: "review" } });
    expect(await screen.findByRole("heading", { level: 1, name: "Your changes" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Changes to review" })).toBeNull();
  });
});

describe("Marks on the writing screens", () => {
  const review = (before, after) => {
    localStorage.setItem("resume:v2", JSON.stringify(after));
    localStorage.setItem("shortlist:review:main", JSON.stringify({ before, kept: [] }));
  };
  const base = { mode: "professional", info: { name: "Sam" }, skills: ["SQL"] };

  it("About you marks each field the AI changed, and only those", async () => {
    review({ ...base, info: { name: "Sam", userdesc: "Old words." } }, { ...base, info: { name: "Sam", userdesc: "New words.", email: "sam@example.com" } });
    mount({ initial: { view: "write/about" } });
    await screen.findByRole("heading", { name: "First, who are you?" });
    const mark = (label) => screen.getByLabelText(label).closest(".field").querySelector(".tag");
    expect(mark("Summary")).toHaveTextContent("Changed by your AI");
    expect(mark("Email")).toHaveTextContent("Changed by your AI");
    expect(screen.getByLabelText("Your name").closest(".field").querySelector(".tag")).toBeNull();
    expect(changed()).toHaveLength(2);
  });

  it("Skills says what the AI added and took out, and marks the new one", async () => {
    review({ ...base, skills: ["SQL", "Excel"] }, { ...base, skills: ["SQL", "Roadmapping"] });
    mount({ initial: { view: "write/skills" } });
    const note = await screen.findByText("Changed by your AI");
    expect(note.parentElement).toHaveTextContent("Added: Roadmapping.");
    expect(note.parentElement).toHaveTextContent("Taken out: Excel.");
    const chips = within(screen.getByRole("list", { name: "skill" })).getAllByRole("listitem");
    expect(chips.map((li) => li.hasAttribute("data-changed"))).toEqual([false, true]);
  });

  it("Education marks the school the AI changed, but not the others", async () => {
    const school = (name) => ({ school: name, course: "BSc", from: "2014", to: "2017" });
    review({ ...base, education: [school("Leeds"), school("York")] }, { ...base, education: [school("Leeds"), { ...school("York"), course: "MSc" }] });
    mount({ initial: { view: "write/education" } });
    await waitFor(() => expect(document.querySelectorAll("[data-entry]")).toHaveLength(2));
    const rows = document.querySelectorAll("[data-entry]");
    expect(rows[0].hasAttribute("data-changed")).toBe(false);
    expect(rows[1].hasAttribute("data-changed")).toBe(true);
    expect(within(rows[1]).getByText("Changed by your AI")).toBeInTheDocument();
  });

  it("More marks a certificate, an interest and a section of the person's own", async () => {
    const talk = (subtitle) => [{ id: "custom-a1", title: "Talks", entries: [{ title: "Paper", subtitle, from: "", to: "", desc: "" }] }];
    const sections = { order: null, hidden: [], added: ["interests"], newPage: [] };
    review(
      { ...base, sections, certificates: [{ name: "AWS", certified: "Amazon" }], interests: [], custom: talk("") },
      { ...base, sections, certificates: [{ name: "AWS", certified: "Amazon Web Services" }], interests: ["Chess"], custom: talk("x") }
    );
    const user = userEvent.setup();
    mount({ initial: { view: "write/more" } });
    for (const [row, expected] of [[/^Certificates, /, 1], [/^Interests, /, 1], [/^Talks, /, 1]]) {
      await user.click(await screen.findByRole("button", { name: row }));
      await waitFor(() => expect(within(document.querySelector(".more-list")).queryAllByText("Changed by your AI")).toHaveLength(expected));
      await user.click(screen.getByRole("button", { name: row }));
    }
  });
});
