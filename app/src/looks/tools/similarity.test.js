import { describe, expect, it } from "vitest";
import { closestPairs, distance } from "./similarity.js";

const grey = (id, ...bytes) => ({ id, data: Uint8Array.from(bytes) });

describe("look-alike scores", () => {
  it("is the mean grey-level difference", () => {
    expect(distance(grey("a", 0, 0, 0, 0), grey("b", 0, 0, 0, 0))).toBe(0);
    expect(distance(grey("a", 0, 0, 0, 0), grey("b", 255, 255, 255, 255))).toBe(255);
    expect(distance(grey("a", 10, 20), grey("b", 20, 10))).toBe(10);
  });

  it("lists the pairs closest first", () => {
    const pairs = closestPairs([grey("a", 0, 0), grey("b", 100, 100), grey("c", 90, 90)]);
    expect(pairs.map((p) => `${p.a}${p.b}`)).toEqual(["bc", "ac", "ab"]);
    expect(pairs[0].score).toBe(10);
  });
});
