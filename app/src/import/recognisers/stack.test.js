import { describe, expect, it } from "vitest";
import { STACK, recognise } from "./index.js";
import { line } from "./lines.js";

const marks = (lines) => lines.map((l) => (l.h ? l.h.id : l.custom ? "custom" : null));

describe("the recogniser stack", () => {
  it("asks the particular recognisers before the generic ones", () => {
    expect(STACK.map((r) => r.name)).toEqual(["known", "styled", "loud"]);
  });

  it("lets the first answer win: a known heading in capitals and the heading style stays a known part", () => {
    const lines = [line("Skills"), line("Go, SQL"), line("EXPERIENCE", { style: "heading", size: 14 }), line("Ledgerline")];
    recognise(lines, { bodySize: 10 });
    expect(marks(lines)).toEqual(["skills", null, "experience", null]);
    expect(lines[2].custom).toBe(undefined);
  });

  it("reads differently with the order turned round, which is why the order is part of the contract", () => {
    const lines = [line("Skills"), line("Go, SQL"), line("EXPERIENCE", { style: "heading", size: 14 }), line("Ledgerline")];
    recognise(lines, { bodySize: 10 }, [...STACK].reverse());
    expect(marks(lines)).toEqual(["skills", null, "custom", null]);
  });

  it("puts a newer recogniser on top, ahead of the ones under it", () => {
    const europass = { name: "europass", isPart: (lines, i) => (lines[i].text === "Work experience" ? { id: "experience", langs: [] } : null) };
    const own = { name: "own", isPart: (lines, i) => (lines[i].text === "Skills" ? { custom: true } : null) };
    const lines = [line("Work experience"), line("Ledgerline"), line("Skills"), line("Go, SQL")];
    recognise(lines, { bodySize: 10 }, [own, europass, ...STACK]);
    expect(marks(lines)).toEqual(["experience", null, "custom", null]);
    expect(lines[0].h.langs).toEqual([]);
  });

  it("opens the generic recognisers only in a column where a known part was seen", () => {
    const lines = [line("SPEAKING"), line("Keynote"), line("Skills", { col: 1 }), line("Go", { col: 1 }), line("TEACHING", { col: 1 }), line("Workshops", { col: 1 })];
    recognise(lines, { bodySize: 10 });
    expect(marks(lines)).toEqual([null, null, "skills", null, "custom", null]);
  });

  it("asks nothing of a bullet, a line in parts or a long line", () => {
    const asked = [];
    const spy = { name: "spy", isPart: (lines, i) => (asked.push(lines[i].text), null) };
    const lines = [line("Skills", { bullet: true }), line("Skills  2019", { parts: ["Skills", "2019"] }), line("x".repeat(61)), line("Skills")];
    recognise(lines, { bodySize: 10 }, [spy, ...STACK]);
    expect(asked).toEqual(["Skills"]);
    expect(marks(lines)).toEqual([null, null, null, "skills"]);
  });
});
