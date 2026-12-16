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
