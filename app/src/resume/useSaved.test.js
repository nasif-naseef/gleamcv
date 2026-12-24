import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSaved } from "./useSaved";
import { browserStore } from "./browserStore";

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

// Reads "k" the way the editor reads a resume: the value, and the version it was read at.
const readK = () => browserStore(localStorage).load("k") ?? { value: "", version: null };
const text = () => localStorage.getItem("k");

describe("useSaved", () => {
  it("reads once before the first render, and saves after every change", () => {
    localStorage.setItem("k", '"first"');
    const read = vi.fn(readK);
    const { result } = renderHook(() => useSaved("k", read));
    expect(result.current.value).toBe("first");
    act(() => result.current.setValue("second"));
    act(() => result.current.setValue("third"));
    expect(text()).toBe('"third"');
    expect(read).toHaveBeenCalledTimes(1);
    expect(result.current.saved).toBe(true);
  });

  it("does not write a blank value nobody touched when nothing was saved, and writes the first change", () => {
    const { result } = renderHook(() => useSaved("k", readK, {}, (v) => v === ""));
    expect(text()).toBeNull();
    act(() => result.current.setValue("typed"));
    expect(text()).toBe('"typed"');
  });

  it("writes a blank value over a saved copy it could not read (as before: the first save replaces it)", () => {
    localStorage.setItem("k", "{broken");
    renderHook(() => useSaved("k", () => ({ value: "", version: "{broken" }), {}, (v) => v === ""));
    expect(text()).toBe('""');
  });

  it("says when the last save failed (storage full), and when one takes again", () => {
    const { result } = renderHook(() => useSaved("k", readK));
    const real = Storage.prototype.setItem;
    const full = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    act(() => result.current.setValue("a"));
    expect(result.current.saved).toBe(false);
    full.mockImplementation(function setItem(key, value) {
      return real.call(this, key, value);
    });
    act(() => result.current.setValue("b"));
    expect(result.current.saved).toBe(true);
    expect(text()).toBe('"b"');
  });

  it("never writes over another tab's copy it has not seen, and hands it to found (not a failed save)", () => {
    localStorage.setItem("k", '"first"');
    const onStale = vi.fn();
    const { result } = renderHook(() => useSaved("k", readK, { found: onStale }));
    localStorage.setItem("k", '"theirs"'); // another tab, before the browser told this one
    act(() => result.current.setValue("mine"));
    expect(text()).toBe('"theirs"');
    expect(onStale).toHaveBeenCalledWith(expect.objectContaining({ version: '"theirs"' }));
    expect(onStale.mock.calls[0][0].value).toBe("theirs");
    expect(result.current.saved).toBe(true);
  });

  it("writes nothing while locked, then writes over what is there once unlocked, then checks again", () => {
    localStorage.setItem("k", '"first"');
    const onStale = vi.fn();
    const hook = renderHook(({ locked }) => useSaved("k", readK, { locked, found: onStale }), { initialProps: { locked: false } });
    localStorage.setItem("k", '"theirs"');
    hook.rerender({ locked: true });
    act(() => hook.result.current.setValue("mine"));
    expect(text()).toBe('"theirs"');
    hook.rerender({ locked: false }); // "Keep mine"
    expect(text()).toBe('"mine"');
    localStorage.setItem("k", '"theirs again"');
    act(() => hook.result.current.setValue("mine, edited"));
    expect(text()).toBe('"theirs again"');
    expect(onStale).toHaveBeenCalledTimes(1);
  });

  it("after the key is cleared on purpose, saves again without calling it stale", () => {
    localStorage.setItem("k", '"first"');
    const onStale = vi.fn();
    const { result } = renderHook(() => useSaved("k", readK, { found: onStale }));
    localStorage.removeItem("k");
    result.current.copy.cleared();
    act(() => result.current.setValue("fresh"));
    expect(text()).toBe('"fresh"');
    expect(onStale).not.toHaveBeenCalled();
  });
});
