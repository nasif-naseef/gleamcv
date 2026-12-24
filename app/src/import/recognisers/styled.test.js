import { describe, expect, it } from "vitest";
import styled from "./styled.js";
import { line } from "./lines.js";

const heading = (text, o = {}) => line(text, { style: "heading", ...o });
const ask = (lines, seen = [0]) => styled.isPart(lines, 0, { seen: new Set(seen), bodySize: 10 });

describe("the styled recogniser", () => {
  it("takes a short line in the heading style as a part of the person's own", () => {
    expect(ask([heading("Speaking"), line("Keynote, Payments Summit 2023")])).toEqual({ custom: true });
  });

  it("needs a heading we know seen first in the same column", () => {
    expect(ask([heading("Speaking"), line("Keynote")], [])).toBeNull();
    expect(ask([heading("Speaking", { col: 1 }), line("Keynote", { col: 1 })], [0])).toBeNull();
  });

  it("needs a line under it that is not a heading we know", () => {
    expect(ask([heading("Speaking")])).toBeNull();
    expect(ask([heading("Speaking"), line("Education")])).toBeNull();
  });

  it("leaves a line in body style, or a long one", () => {
    expect(ask([line("Speaking"), line("Keynote")])).toBeNull();
    expect(ask([heading("A heading that runs on well past forty characters"), line("Keynote")])).toBeNull();
  });
});
