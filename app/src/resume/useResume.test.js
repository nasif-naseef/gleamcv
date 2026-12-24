import { renderHook, act } from "@testing-library/react";
import { beforeEach, test, expect, vi } from "vitest";
import { useResume } from "./useResume";
import { STORAGE_KEY, emptyResume, saveResume } from "./model";
import { browserPaper } from "./paper";
import { newResume } from "./styles";

beforeEach(() => localStorage.clear());

const stored = () => JSON.parse(localStorage.getItem(STORAGE_KEY));

test("starts from whatever is saved", () => {
  const r = emptyResume();
  r.info.name = "Jane";
  saveResume(r);
  const { result } = renderHook(() => useResume());
  expect(result.current.resume.info.name).toBe("Jane");
});

test("setInfo updates a field and persists it", () => {
  const { result } = renderHook(() => useResume());
  act(() => result.current.setInfo("name", "Jane"));
  expect(result.current.resume.info.name).toBe("Jane");
  expect(stored().info.name).toBe("Jane");
});

test("updateEntry changes only the targeted entry", () => {
  const { result } = renderHook(() => useResume());
  act(() => result.current.addEntry("certificates"));
  act(() => result.current.updateEntry("certificates", 1, "name", "AWS"));
  const certs = result.current.resume.certificates;
  expect(certs[1].name).toBe("AWS");
  expect(certs[0].name).toBe("");
  expect(stored().certificates[1].name).toBe("AWS");
});

test("removeEntry removes by index but always leaves one entry", () => {
  const { result } = renderHook(() => useResume());
  act(() => result.current.addEntry("projects"));
  act(() => result.current.updateEntry("projects", 1, "name", "Keep"));
  act(() => result.current.removeEntry("projects", 0));
  expect(result.current.resume.projects.map((p) => p.name)).toEqual(["Keep"]);
  act(() => result.current.removeEntry("projects", 0));
  expect(result.current.resume.projects).toEqual([{ name: "", link: "", tech: "", desc: "" }]);
});

test("addEntry appends a blank entry", () => {
  const { result } = renderHook(() => useResume());
  act(() => result.current.addEntry("education"));
  expect(result.current.resume.education).toHaveLength(2);
  expect(result.current.resume.education[1].school).toBe("");
});

test("addTag trims, ignores blanks, and removeTag removes by index", () => {
  const { result } = renderHook(() => useResume());
  act(() => result.current.addTag("skills", "  JS "));
  act(() => result.current.addTag("skills", "   "));
  act(() => result.current.addTag("skills", "Go"));
  expect(result.current.resume.skills).toEqual(["JS", "Go"]);
  act(() => result.current.removeTag("skills", 0));
  expect(result.current.resume.skills).toEqual(["Go"]);
});

test("setTheme merges, and the font is persisted", () => {
  const { result } = renderHook(() => useResume());
  const before = result.current.resume.theme.primary;
  act(() => result.current.setTheme({ fontFamily: "Georgia" }));
  expect(result.current.resume.theme.fontFamily).toBe("Georgia");
  expect(result.current.resume.theme.primary).toBe(before);
  expect(stored().theme.fontFamily).toBe("Georgia");
});

test("choosePalette sets colours and active index; savePalette appends", () => {
  const { result } = renderHook(() => useResume());
  act(() => result.current.choosePalette(2));
  expect(result.current.resume.theme).toMatchObject({ primary: "#1f1d1a", secondary: "#8a7d12", activeIndex: 2 });
  const before = result.current.resume.theme.palette.length;
  act(() => result.current.savePalette(["#111111", "#222222"]));
  expect(result.current.resume.theme.palette).toHaveLength(before + 1);
  expect(result.current.resume.theme.palette.at(-1)).toEqual(["#111111", "#222222"]);
  expect(result.current.resume.theme).toMatchObject({ primary: "#111111", activeIndex: before });
});

test("reset clears everything", () => {
  const { result } = renderHook(() => useResume());
  act(() => result.current.setInfo("name", "Jane"));
  localStorage.setItem("name", "legacy");
  act(() => result.current.reset());
  expect(result.current.resume).toEqual(newResume(browserPaper()));
  expect(localStorage.getItem("name")).toBeNull();
});

test("undoRemove puts a removed entry back where it was", () => {
  const { result } = renderHook(() => useResume());
  act(() => result.current.updateEntry("projects", 0, "name", "A"));
  act(() => result.current.addEntry("projects"));
  act(() => result.current.updateEntry("projects", 1, "name", "B"));
  act(() => result.current.removeEntry("projects", 0));
  expect(result.current.removed).toMatchObject({ section: "projects", index: 0 });
  act(() => result.current.undoRemove());
  expect(result.current.resume.projects.map((p) => p.name)).toEqual(["A", "B"]);
  expect(result.current.removed).toBeNull();
});

test("undoing removal of the only entry replaces the blank placeholder", () => {
  const { result } = renderHook(() => useResume());
  act(() => result.current.updateEntry("education", 0, "school", "MIT"));
  act(() => result.current.removeEntry("education", 0));
  act(() => result.current.undoRemove());
  expect(result.current.resume.education.map((e) => e.school)).toEqual(["MIT"]);
});

test("moveEntry swaps neighbours and ignores moves past the ends", () => {
  const { result } = renderHook(() => useResume());
  act(() => result.current.updateEntry("experience", 0, "postname", "Old"));
  act(() => result.current.addEntry("experience"));
  act(() => result.current.updateEntry("experience", 1, "postname", "New"));
  act(() => result.current.moveEntry("experience", 1, -1));
  expect(result.current.resume.experience.map((e) => e.postname)).toEqual(["New", "Old"]);
  act(() => result.current.moveEntry("experience", 0, -1));
  expect(result.current.resume.experience.map((e) => e.postname)).toEqual(["New", "Old"]);
});

test("savePalette does not duplicate, and only custom palettes can be removed", () => {
  const { result } = renderHook(() => useResume());
  const before = result.current.resume.theme.palette.length;
  act(() => result.current.savePalette(["#111111", "#222222"]));
  act(() => result.current.savePalette(["#111111", "#222222"]));
  expect(result.current.resume.theme.palette).toHaveLength(before + 1);
  act(() => result.current.removePalette(0));
  expect(result.current.resume.theme.palette).toHaveLength(before + 1);
  act(() => result.current.removePalette(before));
  expect(result.current.resume.theme.palette).toHaveLength(before);
  expect(result.current.resume.theme.activeIndex).toBe(-1);
});

// Closing the tab while the last write failed would lose what was typed.
test("asks before the tab closes only while the last write failed", () => {
  const closing = () => {
    const event = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  };
  const real = Storage.prototype.setItem;
  const { result } = renderHook(() => useResume());
  act(() => result.current.setInfo("name", "Jane"));
  expect(result.current.saved).toBe(true);
  expect(closing()).toBe(false);

  const full = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("QuotaExceededError");
  });
  act(() => result.current.setInfo("name", "Jane Doe"));
  expect(result.current.saved).toBe(false);
  expect(closing()).toBe(true);

  full.mockImplementation(real);
  act(() => result.current.setInfo("name", "Jane D"));
  expect(result.current.saved).toBe(true);
  expect(closing()).toBe(false);
  full.mockRestore();
});

test("stops asking once the page is gone", () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("QuotaExceededError");
  });
  const { result, unmount } = renderHook(() => useResume());
  act(() => result.current.setInfo("name", "Jane"));
  unmount();
  const event = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(event);
  expect(event.defaultPrevented).toBe(false);
  vi.restoreAllMocks();
});

test("never writes over a copy another tab saved before this one heard of it, and tells the lock", () => {
  const onStale = vi.fn();
  const { result } = renderHook(() => useResume(STORAGE_KEY, { found: onStale }));
  act(() => result.current.setInfo("name", "Mine"));
  expect(stored().info.name).toBe("Mine");
  const theirs = JSON.stringify({ ...stored(), info: { ...stored().info, name: "Theirs" } });
  localStorage.setItem(STORAGE_KEY, theirs); // the other tab's write; no storage event yet
  act(() => result.current.setInfo("name", "Mine, edited"));
  expect(localStorage.getItem(STORAGE_KEY)).toBe(theirs);
  expect(onStale).toHaveBeenCalledWith(expect.objectContaining({ version: theirs }));
  expect(result.current.saved).toBe(true); // not a full device
});

test("after Clear all and its undo, saving carries on over its own copy", () => {
  const onStale = vi.fn();
  const { result } = renderHook(() => useResume(STORAGE_KEY, { found: onStale }));
  act(() => result.current.setInfo("name", "Jane"));
  act(() => result.current.reset());
  expect(stored().info.name).toBe("");
  act(() => result.current.undoRemove());
  expect(stored().info.name).toBe("Jane");
  act(() => result.current.setInfo("name", "Jane D."));
  expect(stored().info.name).toBe("Jane D.");
  expect(onStale).not.toHaveBeenCalled();
});
