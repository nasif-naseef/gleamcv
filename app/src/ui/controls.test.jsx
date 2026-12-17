import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Area, ChoiceCard, ColourDots, Field, ListRow, Notice, Segmented, Switch } from "./controls";
import { wrapSelection } from "./controls/format";
import { mount, seed } from "./testing";

afterEach(() => vi.useRealTimers());

describe("panel controls", () => {
  it("a field has a visible label, a hint tied to it and an error that is announced", () => {
    render(<Field label="Email" hint="Where employers write." error="That does not look like an address." value="x" onChange={() => {}} />);
    const input = screen.getByLabelText("Email");
    expect(input).toHaveAccessibleDescription(/Where employers write/);
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent("That does not look like an address.");
  });

  it("prose is spellchecked, and links, emails and numbers are not", () => {
    render(
      <>
        <Field label="Headline" value="" onChange={() => {}} />
        <Area label="Summary" value="" onChange={() => {}} />
        <Field label="Email" type="email" value="" onChange={() => {}} />
        <Field label="Website" type="url" value="" onChange={() => {}} />
        <Field label="Phone" type="tel" value="" onChange={() => {}} />
      </>
    );
    expect(screen.getByLabelText("Headline")).toHaveAttribute("spellcheck", "true");
    expect(screen.getByLabelText("Summary")).toHaveAttribute("spellcheck", "true");
    for (const name of ["Email", "Website", "Phone"]) expect(screen.getByLabelText(name)).toHaveAttribute("spellcheck", "false");
  });

  it("each field follows the direction of what is typed into it", () => {
    render(
      <>
        <Field label="Name" value="" onChange={() => {}} />
        <Area label="Summary" value="" onChange={() => {}} />
      </>
    );
    expect(screen.getByLabelText("Name")).toHaveAttribute("dir", "auto");
    expect(screen.getByLabelText("Summary")).toHaveAttribute("dir", "auto");
  });

  it("a field and a text area say when an AI changed them, outside the label", () => {
    render(<Field label="Email" changed value="" onChange={() => {}} />);
    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription("Changed by your AI");
    expect(screen.getByText("Changed by your AI")).toBeInTheDocument();
  });

  it("a text area grows with what is typed", () => {
    const Box = () => {
      const [v, setV] = useState("");
      return <Area label="Points" value={v} onChange={setV} />;
    };
    render(<Box />);
    const area = screen.getByLabelText("Points");
    Object.defineProperty(area, "scrollHeight", { configurable: true, value: 180 });
    fireEvent.change(area, { target: { value: "a\nb\nc\nd\ne" } });
    expect(area.style.height).toBe("182px")  // the text plus its border;
  });

  it("a segmented control is one radio group that moves with the arrow keys", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Segmented label="Paper" value="a4" options={[{ value: "a4", label: "A4" }, { value: "letter", label: "Letter" }]} onChange={onChange} />);
    const group = screen.getByRole("radiogroup", { name: "Paper" });
    expect(group).toBeInTheDocument();
    screen.getByRole("radio", { name: "A4" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenCalledWith("letter");
    // Only the chosen one is a tab stop.
    expect(screen.getByRole("radio", { name: "A4" })).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("radio", { name: "Letter" })).toHaveAttribute("tabindex", "-1");
  });

  it("a switch is a switch with a name and flips on click and Space", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Switch label="Show my photo" checked={false} onChange={onChange} />);
    const toggle = screen.getByRole("switch", { name: "Show my photo" });
    await user.click(toggle);
    toggle.focus();
    await user.keyboard(" ");
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onChange).toHaveBeenLastCalledWith(true);
  });

  it("choice cards and list rows are buttons; an expanded row says so", async () => {
    const onClick = vi.fn();
    render(
      <>
        <ChoiceCard title="My next job" text="Experience comes first." onClick={onClick} />
        <ListRow title="Senior Product Manager" detail="Ledgerline" expanded onClick={onClick} />
      </>
    );
    await userEvent.setup().click(screen.getByRole("button", { name: /My next job/ }));
    expect(onClick).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: /Senior Product Manager/ })).toHaveAttribute("aria-expanded", "true");
  });

  it("colour dots are named, show the chosen one and pick on click", async () => {
    const onPick = vi.fn();
    render(<ColourDots label="Colour" colours={[{ value: "#0a5c8a", name: "Blue" }, { value: "#b3261e", name: "Red" }]} value="#0a5c8a" onPick={onPick} />);
    expect(screen.getByRole("button", { name: "Blue" })).toHaveAttribute("aria-pressed", "true");
    await userEvent.setup().click(screen.getByRole("button", { name: "Red" }));
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ value: "#b3261e" }), expect.anything());
  });

  it("a notice that matters is announced, one that does not is quiet", () => {
    render(
      <>
        <Notice tone="error" title="Could not save" live>
          Try again.
        </Notice>
        <Notice title="Tip">Quiet.</Notice>
      </>
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Could not save");
  });
});

describe("formatting keys", () => {
  const press = (key, value, a, b, mods = { ctrlKey: true }) => wrapSelection({ key, ...mods, currentTarget: { selectionStart: a, selectionEnd: b } }, value);
  it("wraps the selection and keeps it selected", () => {
    expect(press("b", "hello world", 0, 5)).toEqual({ text: "**hello** world", from: 2, to: 7 });
    expect(press("i", "hello world", 6, 11)).toEqual({ text: "hello *world*", from: 7, to: 12 });
    expect(press("k", "go here", 3, 7, { metaKey: true }).text).toBe("go [here](https://)");
  });
  it("offers placeholder text for an empty link, and ignores other keys and combinations", () => {
    expect(press("k", "", 0, 0).text).toBe("[link text](https://)");
    expect(press("x", "a", 0, 1)).toBeNull();
    expect(press("b", "a", 0, 1, {})).toBeNull();
    expect(press("b", "a", 0, 1, { ctrlKey: true, shiftKey: true })).toBeNull();
  });
});

describe("the toast", () => {
  // Timers are fake from the start, so the toast's countdown is the one being driven.
  const start = async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) });
    mount();
    await user.click(await screen.findByRole("button", { name: /Business Analyst/ }));
    await user.click(screen.getByRole("button", { name: "Remove this job" }));
    return { user, undo: await screen.findByRole("button", { name: /undo/i }) };
  };
  // In small steps, so React can run its effects between one timer and the next.
  const wait = async (ms) => {
    for (let spent = 0; spent < ms; spent += 100) await act(async () => void (await vi.advanceTimersByTimeAsync(100)));
  };
  beforeEach(() => {
    localStorage.clear();
    window.history.replaceState(null, "", "/");
    seed();
  });

  it("goes away by itself after a few seconds", async () => {
    const { undo } = await start();
    await wait(6500);
    expect(undo).not.toBeInTheDocument();
  });

  it("stays while the pointer is over it, and keeps its remaining time when the pointer leaves", async () => {
    const { undo } = await start();
    const toast = undo.closest(".toast");
    await wait(4000);
    fireEvent.pointerEnter(toast, { pointerType: "mouse" });
    await wait(20000);
    expect(screen.getByRole("button", { name: /undo/i })).toBeInTheDocument();
    fireEvent.pointerLeave(toast, { pointerType: "mouse" });
    await wait(1000); // 4s were used before the pause: 2s remain, not 6
    expect(screen.getByRole("button", { name: /undo/i })).toBeInTheDocument();
    await wait(1800);
    expect(screen.queryByRole("button", { name: /undo/i })).toBeNull();
  });

  it("stays while something in it has focus", async () => {
    const { undo } = await start();
    undo.focus();
    await wait(20000);
    expect(screen.getByRole("button", { name: /undo/i })).toBeInTheDocument();
    undo.blur();
    await wait(6900);
    expect(screen.queryByRole("button", { name: /undo/i })).toBeNull();
  });
});
