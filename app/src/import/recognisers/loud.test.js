import { describe, expect, it } from "vitest";
import loud from "./loud.js";
import { line } from "./lines.js";

const ask = (lines, i = 0, seen = [0]) => loud.isPart(lines, i, { seen: new Set(seen), bodySize: 10 });

describe("the loud recogniser", () => {
  it("takes a short line in capitals as a part of the person's own", () => {
    expect(ask([line("SPEAKING"), line("Keynote, Payments Summit 2023")])).toEqual({ custom: true });
  });

  it("takes a short line in bigger type", () => {
    expect(ask([line("Speaking", { size: 12 }), line("Keynote")])).toEqual({ custom: true });
    expect(ask([line("Speaking", { size: 11 }), line("Keynote")])).toBeNull();
  });

  it("needs a heading we know seen first in the same column", () => {
    expect(ask([line("SPEAKING"), line("Keynote")], 0, [])).toBeNull();
  });

  it("leaves a run of capitals, which is more likely a name or a title block", () => {
    expect(ask([line("SPEAKING"), line("KEYNOTES")])).toBeNull();
    expect(ask([line("MAYA"), line("SPEAKING"), line("Keynote")], 1)).toBeNull();
  });

  it("leaves short capitals, numbers, names and long lines", () => {
    expect(ask([line("TALKS"), line("Keynote")])).toEqual({ custom: true });
    expect(ask([line("CV"), line("Keynote")])).toBeNull();
    expect(ask([line("TALKS 2023"), line("Keynote")])).toBeNull();
    expect(ask([line("Maya Okafor", { size: 14 }), line("Keynote")])).toBeNull();
    expect(ask([line("TALKS AND OTHER PUBLIC WORK"), line("Keynote")])).toBeNull();
  });

  it("needs a line under it that is not a heading we know", () => {
    expect(ask([line("SPEAKING")])).toBeNull();
    expect(ask([line("SPEAKING"), line("Education")])).toBeNull();
  });
});
