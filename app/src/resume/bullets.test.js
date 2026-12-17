import { describe, expect, it } from "vitest";
import { bulletLines, stripBullet } from "./bullets";

describe("bullet lines", () => {
  it("drops the marker people type", () => {
    expect(stripBullet("- Led a team")).toBe("Led a team");
    expect(stripBullet("* Led a team")).toBe("Led a team");
    expect(stripBullet("• Led a team")).toBe("Led a team");
    expect(stripBullet("•Led a team")).toBe("Led a team");
    expect(stripBullet("  -   Led a team  ")).toBe("Led a team");
  });

  it("keeps a minus sign that belongs to the text", () => {
    expect(stripBullet("-30% load time")).toBe("-30% load time");
    expect(stripBullet("-5 kg in a month")).toBe("-5 kg in a month");
    expect(stripBullet("- -30% load time")).toBe("-30% load time");
  });

  it("keeps italic and bold markers", () => {
    expect(stripBullet("*Awarded* twice")).toBe("*Awarded* twice");
    expect(stripBullet("**Awarded** twice")).toBe("**Awarded** twice");
  });

  it("splits a description into lines and skips empty ones", () => {
    expect(bulletLines("- one\n\n-30% two\n-\n  \n* three")).toEqual(["one", "-30% two", "three"]);
    expect(bulletLines(undefined)).toEqual([]);
  });
});

describe("markers pasted from Word", () => {
  it("drops an en dash, a numbered marker and other bullet glyphs but keeps numbers in the text", () => {
    expect(stripBullet("– Trained 40 staff")).toBe("Trained 40 staff");
    expect(stripBullet("1. numbered point")).toBe("numbered point");
    expect(stripBullet("2) second")).toBe("second");
    expect(stripBullet("▪ square")).toBe("square");
    expect(stripBullet("3.5 years of support")).toBe("3.5 years of support");
    expect(stripBullet("-30% load time")).toBe("-30% load time");
  });
});
