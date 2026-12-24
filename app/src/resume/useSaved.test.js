import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useSaved } from "./useSaved";
import { browserStore } from "./browserStore";
import { heldCopy } from "./store";

beforeEach(() => localStorage.clear());

const fakeCopy = (answer = { ok: true, version: 1 }) => ({ save: vi.fn(() => answer), overwrite: vi.fn(() => ({ ok: true, version: 2 })) });

describe("useSaved", () => {
  it("saves the value on first render and after every change", () => {
    const copy = fakeCopy();
    const hook = renderHook(({ value }) => useSaved(copy, value), { initialProps: { value: "a" } });
    hook.rerender({ value: "b" });
    expect(copy.save.mock.calls.map((c) => c[0])).toEqual(["a", "b"]);
    expect(hook.result.current).toBe(true);
  });

  it("does not write a value that skip says to leave", () => {
    const copy = fakeCopy();
    renderHook(() => useSaved(copy, "blank", { skip: (v) => v === "blank" }));
    expect(copy.save).not.toHaveBeenCalled();
  });

  it("says when the last save failed, and when one takes again", () => {
    const copy = fakeCopy({ ok: false, error: new Error("full") });
    const hook = renderHook(({ value }) => useSaved(copy, value), { initialProps: { value: "a" } });
    expect(hook.result.current).toBe(false);
    copy.save.mockReturnValue({ ok: true, version: 3 });
    hook.rerender({ value: "b" });
    expect(hook.result.current).toBe(true);
  });

  it("writes nothing while locked, then writes over what is there once unlocked", () => {
    const copy = fakeCopy();
    const hook = renderHook(({ value, locked }) => useSaved(copy, value, { locked }), { initialProps: { value: "a", locked: true } });
    hook.rerender({ value: "b", locked: true });
    expect(copy.save).not.toHaveBeenCalled();
    hook.rerender({ value: "b", locked: false });
    expect(copy.overwrite).toHaveBeenCalledWith("b");
    hook.rerender({ value: "c", locked: false });
    expect(copy.save).toHaveBeenCalledWith("c");
    expect(copy.overwrite).toHaveBeenCalledTimes(1);
  });

  it("hands a refused (stale) save to onStale, and does not call it a failed save", () => {
    const stale = { version: "theirs", value: { a: 2 } };
    const copy = fakeCopy({ ok: false, stale });
    const onStale = vi.fn();
    const hook = renderHook(() => useSaved(copy, "mine", { onStale }));
    expect(onStale).toHaveBeenCalledWith(stale);
    expect(hook.result.current).toBe(true);
  });

  it("with the browser's store: never writes over another tab's copy it has not seen", () => {
    localStorage.setItem("k", '"first"');
    const copy = heldCopy(browserStore(localStorage), "k", '"first"');
    const onStale = vi.fn();
    const hook = renderHook(({ value }) => useSaved(copy, value, { onStale }), { initialProps: { value: "mine" } });
    expect(localStorage.getItem("k")).toBe('"mine"');
    localStorage.setItem("k", '"theirs"'); // another tab, before the browser told this one
    hook.rerender({ value: "mine, edited" });
    expect(localStorage.getItem("k")).toBe('"theirs"');
    expect(onStale).toHaveBeenCalledWith(expect.objectContaining({ version: '"theirs"' }));
  });
});
