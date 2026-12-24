import { describe, expect, it } from "vitest";
import { isStale, staleAnswer } from "./store";

describe("isStale", () => {
  it("is stale only when a version was named and the saved one is another", () => {
    expect(isStale(undefined, 3)).toBe(false);
    expect(isStale(3, 3)).toBe(false);
    expect(isStale(null, null)).toBe(false);
    expect(isStale(2, 3)).toBe(true);
    expect(isStale(null, 1)).toBe(true);
    expect(isStale(1, null)).toBe(true);
  });

  it("answers a stale save with the copy saved now", () => {
    expect(staleAnswer(4, { a: 1 })).toEqual({ ok: false, stale: { version: 4, value: { a: 1 } } });
  });
});
