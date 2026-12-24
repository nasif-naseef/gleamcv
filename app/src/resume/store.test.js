import { describe, expect, it } from "vitest";
import { heldCopy, isStale, staleAnswer } from "./store";

// The smallest store that keeps the interface: versions count saves, as a live session's do.
function memoryStore() {
  const data = new Map();
  return {
    data,
    load: (key) => (data.has(key) ? { ...data.get(key) } : null),
    save(key, value, { version } = {}) {
      const current = data.get(key)?.version ?? null;
      if (isStale(version, current)) return staleAnswer(current, data.get(key)?.value);
      const next = { value, version: (current ?? 0) + 1 };
      data.set(key, next);
      return { ok: true, version: next.version };
    },
    list: () => [...data.keys()],
    watch: () => () => {},
  };
}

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

describe("heldCopy", () => {
  it("saves over the copy it last read or wrote, and keeps each new version", () => {
    const store = memoryStore();
    const copy = heldCopy(store, "k");
    expect(copy.version()).toBeNull();
    expect(copy.save("one")).toEqual({ ok: true, version: 1 });
    expect(copy.save("two")).toEqual({ ok: true, version: 2 });
    expect(copy.version()).toBe(2);
    expect(store.load("k")).toEqual({ value: "two", version: 2 });
  });

  it("starts from the version it is given", () => {
    const store = memoryStore();
    store.save("k", "theirs");
    expect(heldCopy(store, "k", 1).save("mine")).toEqual({ ok: true, version: 2 });
  });

  it("refuses a save when someone else saved since, and writes nothing", () => {
    const store = memoryStore();
    const copy = heldCopy(store, "k");
    copy.save("mine");
    store.save("k", "theirs");
    expect(copy.save("mine, edited")).toEqual({ ok: false, stale: { version: 2, value: "theirs" } });
    expect(store.load("k").value).toBe("theirs");
    expect(copy.version()).toBe(1);
  });

  it("overwrites when told to, and then saves over its own copy again", () => {
    const store = memoryStore();
    const copy = heldCopy(store, "k");
    copy.save("mine");
    store.save("k", "theirs");
    expect(copy.overwrite("mine, kept")).toEqual({ ok: true, version: 3 });
    expect(copy.save("mine, edited")).toEqual({ ok: true, version: 4 });
  });

  it("after the key was removed on purpose, expects nothing there", () => {
    const store = memoryStore();
    const copy = heldCopy(store, "k");
    copy.save("mine");
    store.data.delete("k");
    expect(copy.save("x").ok).toBe(false);
    copy.cleared();
    expect(copy.save("fresh")).toEqual({ ok: true, version: 1 });
  });

  it("does not move its version when a save fails", () => {
    const failing = { save: () => ({ ok: false, error: new Error("full") }) };
    const copy = heldCopy(failing, "k", 5);
    expect(copy.save("x").ok).toBe(false);
    expect(copy.version()).toBe(5);
  });
});
