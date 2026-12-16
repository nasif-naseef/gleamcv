import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LOOKS } from "../../looks";
import { newResume } from "../../resume/styles";
import { sampleResume } from "../testing";
import LookGrid from "./LookGrid";
import { clearThumbCache, drawnCount } from "./LookThumb";
import { allEntries } from "./looks";
import { normalizeResume } from "../../resume/model";

// 108 templates, made by repeating the six we have, with names and sentences of any length.
const many = () => {
  const base = allEntries(newResume("a4", "professional"));
  return Array.from({ length: 108 }, (_, i) => {
    const e = base[i % base.length];
    return { ...e, id: e.id, key: i, name: i % 7 === 0 ? `${e.name} ${"very long name ".repeat(12)}` : e.name, summary: i % 5 === 0 ? "A long sentence. ".repeat(20) : e.summary };
  });
};
let observers;
beforeEach(() => {
  clearThumbCache();
  observers = [];
  globalThis.IntersectionObserver = class {
    constructor(cb) { this.cb = cb; observers.push(this); }
    observe(el) { this.el = el; }
    disconnect() {}
  };
});
afterEach(() => delete globalThis.IntersectionObserver);

describe("a grid of 108 templates", () => {
  it("draws only the pictures that are near the view, and reuses them", async () => {
    const resume = normalizeResume(sampleResume);
    const entries = many().map((e, i) => ({ ...e, id: LOOKS[i % LOOKS.length].id }));
    const before = drawnCount();
    const { container } = render(<LookGrid entries={entries} selected={entries[0].id} onPick={() => {}} base={resume} live={resume} content="x" />);
    expect(container.querySelectorAll('[role="radio"]')).toHaveLength(108);
    expect(drawnCount() - before).toBe(0);
    // twelve scroll into view
    const { act } = await import("@testing-library/react");
    act(() => observers.slice(0, 12).forEach((o) => o.cb([{ isIntersecting: true }])));
    expect(drawnCount() - before).toBe(12);
    // they leave and come back: the markup is put back, nothing is drawn again
    act(() => observers.slice(0, 12).forEach((o) => o.cb([{ isIntersecting: false }])));
    expect(container.querySelectorAll(".look-thumb .resume")).toHaveLength(0);
    act(() => observers.slice(0, 12).forEach((o) => o.cb([{ isIntersecting: true }])));
    expect(drawnCount() - before).toBe(12);
    expect(container.querySelectorAll(".look-thumb .resume").length).toBe(12);
  });

  it("keeps one tab stop and long names inside their card", () => {
    const resume = normalizeResume(sampleResume);
    const entries = many().slice(0, 6);
    const { container } = render(<LookGrid entries={entries} selected={entries[3].id} onPick={() => {}} base={resume} live={resume} content="x" />);
    expect(container.querySelectorAll('[role="radio"][tabindex="0"]')).toHaveLength(1);
    const long = [...container.querySelectorAll(".look-name")].find((n) => n.textContent.length > 100);
    expect(long).toBeTruthy();
    expect(screen.getAllByRole("radio")[0]).toHaveAttribute("title");
  });
});
