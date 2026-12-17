import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { askToKeep, PERSIST_KEY, useKeepAfterFirstEdit } from "./persist";
import { BACKUP_KEY, backupLine, lastBackup, recordBackup } from "./backup";
import { createFileSaver, fileSaveSupported, useFileSave, WRITE_DELAY } from "./fileSave";
import { installStorageFallback, memoryStorage, storageState } from "./storage";
import { useStaleLock } from "./stale";

afterEach(() => {
  vi.useRealTimers();
  localStorage.clear();
});

const fakeWindow = (storage) => {
  const target = new EventTarget();
  return Object.assign(target, { localStorage: storage });
};
const storageEvent = (win, init) => act(() => win.dispatchEvent(Object.assign(new Event("storage"), { storageArea: win.localStorage, ...init })));

describe("two tabs", () => {
  const setup = (key = "resume:v2", mine = "mine") => {
    const win = fakeWindow({});
    const load = vi.fn();
    const hook = renderHook(() => useStaleLock(key, win));
    act(() => hook.result.current.bind({ current: () => mine, load }));
    return { win, load, hook };
  };

  it("locks saving when another tab saves a different copy, and offers both choices", () => {
    const { win, hook } = setup();
    expect(hook.result.current.locked).toBe(false);
    storageEvent(win, { key: "resume:v2", newValue: "theirs" });
    expect(hook.result.current.locked).toBe(true);
    expect(hook.result.current.newer.text).toBe("theirs");
  });

  it("loads the newer copy into this tab and unlocks", () => {
    const { win, load, hook } = setup();
    storageEvent(win, { key: "resume:v2", newValue: "theirs" });
    act(() => hook.result.current.loadNewer());
    expect(load).toHaveBeenCalledWith("theirs");
    expect(hook.result.current.locked).toBe(false);
  });

  it("keeps this tab's copy and unlocks, without loading anything", () => {
    const { win, load, hook } = setup();
    storageEvent(win, { key: "resume:v2", newValue: "theirs" });
    act(() => hook.result.current.keepMine());
    expect(load).not.toHaveBeenCalled();
    expect(hook.result.current.locked).toBe(false);
  });

  it("ignores other keys and copies that match this tab's", () => {
    const { win, hook } = setup();
    storageEvent(win, { key: "jobs:v1", newValue: "x" });
    storageEvent(win, { key: "resume:v2", newValue: "mine" });
    expect(hook.result.current.locked).toBe(false);
  });

  it("treats a cleared storage as a newer, empty copy", () => {
    const { win, hook } = setup();
    storageEvent(win, { key: null, newValue: null });
    expect(hook.result.current.locked).toBe(true);
    expect(hook.result.current.newer.text).toBeNull();
  });

  it("ignores another storage area (session storage)", () => {
    const { win, hook } = setup();
    storageEvent(win, { key: "resume:v2", newValue: "theirs", storageArea: {} });
    expect(hook.result.current.locked).toBe(false);
  });
});

describe("storage that is blocked or full", () => {
  const blockedWindow = () => ({
    get localStorage() {
      throw new DOMException("denied", "SecurityError");
    },
  });
  const fullWindow = () => ({
    localStorage: {
      setItem() {
        throw new DOMException("full", "QuotaExceededError");
      },
      removeItem() {},
    },
  });

  it("tells ok, full and blocked apart", () => {
    expect(storageState({ localStorage: memoryStorage() })).toBe("ok");
    expect(storageState(fullWindow())).toBe("full");
    expect(storageState(blockedWindow())).toBe("blocked");
  });

  it("replaces blocked storage with a memory copy that works like storage", () => {
    const win = blockedWindow();
    const result = installStorageFallback(win);
    expect(result.blocked).toBe(true);
    win.localStorage.setItem("resume:v2", "{}");
    expect(win.localStorage.getItem("resume:v2")).toBe("{}");
    expect(win.localStorage.getItem("nothing")).toBeNull();
    win.localStorage.removeItem("resume:v2");
    expect(win.localStorage.length).toBe(0);
  });

  it("gives a blocked session copy a memory copy too, so reading it cannot stop the page", () => {
    const win = blockedWindow();
    Object.defineProperty(win, "sessionStorage", { configurable: true, get: () => { throw new DOMException("blocked", "SecurityError"); } });
    installStorageFallback(win);
    win.sessionStorage.setItem("a", "1");
    expect(win.sessionStorage.getItem("a")).toBe("1");
  });

  it("leaves working or full storage alone (the data layer reports a full one as not saved)", () => {
    const win = fullWindow();
    const before = win.localStorage;
    expect(installStorageFallback(win)).toMatchObject({ blocked: false, state: "full" });
    expect(win.localStorage).toBe(before);
  });
});

describe("asking the browser to keep the data", () => {
  const nav = (over = {}) => ({ storage: { persisted: vi.fn(async () => false), persist: vi.fn(async () => true), ...over } });

  it("asks once and remembers the answer", async () => {
    const n = nav();
    expect(await askToKeep({ nav: n, storage: localStorage, now: 1000 })).toBe("granted");
    expect(n.storage.persist).toHaveBeenCalledTimes(1);
    expect(JSON.parse(localStorage.getItem(PERSIST_KEY))).toEqual({ result: "granted", at: 1000 });
  });

  it("does not ask again within a week of a refusal, then asks again", async () => {
    const n = nav({ persist: vi.fn(async () => false) });
    expect(await askToKeep({ nav: n, storage: localStorage, now: 0 })).toBe("denied");
    expect(await askToKeep({ nav: n, storage: localStorage, now: 3 * 86400000 })).toBe("later");
    expect(n.storage.persist).toHaveBeenCalledTimes(1);
    expect(await askToKeep({ nav: n, storage: localStorage, now: 8 * 86400000 })).toBe("denied");
    expect(n.storage.persist).toHaveBeenCalledTimes(2);
  });

  it("does nothing when the browser cannot", async () => {
    expect(await askToKeep({ nav: {}, storage: localStorage })).toBe("unsupported");
    expect(await askToKeep({ nav: nav({ persisted: async () => true }), storage: localStorage })).toBe("granted");
  });

  it("asks after the first real edit, not on arrival", async () => {
    const n = nav();
    const empty = (r) => r.text === "";
    const { rerender } = renderHook(({ resume }) => useKeepAfterFirstEdit(resume, empty, { nav: n, storage: localStorage }), { initialProps: { resume: { text: "a" } } });
    await act(async () => {});
    expect(n.storage.persist).not.toHaveBeenCalled();
    rerender({ resume: { text: "" } }); // changed, but empty: not a real edit
    await act(async () => {});
    expect(n.storage.persist).not.toHaveBeenCalled();
    rerender({ resume: { text: "b" } });
    rerender({ resume: { text: "c" } });
    await act(async () => {});
    expect(n.storage.persist).toHaveBeenCalledTimes(1);
  });
});

describe("last backup", () => {
  it("records the date and says it in plain words", () => {
    expect(lastBackup()).toBeNull();
    recordBackup(new Date("2026-12-03T10:00:00Z"));
    expect(lastBackup().toISOString()).toBe("2026-12-03T10:00:00.000Z");
    expect(localStorage.getItem(BACKUP_KEY)).toBeTruthy();
    const now = new Date(2026, 11, 3, 18);
    expect(backupLine(null, now)).toMatch(/never/);
    expect(backupLine(new Date(2026, 11, 3, 1), now)).toBe("Last backup: today.");
    expect(backupLine(new Date(2026, 11, 2, 23), now)).toBe("Last backup: yesterday.");
    expect(backupLine(new Date(2026, 10, 3), now)).toBe("Last backup: 3 Nov.");
    expect(backupLine(new Date(2025, 10, 3), now)).toBe("Last backup: 3 Nov 2025.");
  });
});

// A file handle that records what is written to it.
const fakeHandle = (over = {}) => {
  const writes = [];
  return {
    name: "resume.json",
    writes,
    queryPermission: vi.fn(async () => "granted"),
    requestPermission: vi.fn(async () => "granted"),
    createWritable: vi.fn(async () => ({
      write: async (text) => writes.push(text),
      close: async () => {},
    })),
    ...over,
  };
};
const memoryHandles = () => {
  const map = new Map();
  return { get: async (id) => map.get(id) ?? null, set: async (id, h) => void map.set(id, h), delete: async (id) => void map.delete(id), map };
};

describe("saving to a file", () => {
  it("writes the backup as soon as a file is picked, and remembers the handle", async () => {
    const handle = fakeHandle();
    const store = memoryHandles();
    const onWrite = vi.fn();
    const saver = createFileSaver({ id: "main", store, picker: async () => handle, onWrite });
    expect(await saver.choose("resume.json", "{A}")).toBe(true);
    expect(handle.writes).toEqual(["{A}"]);
    expect(saver.state).toMatchObject({ status: "ok", name: "resume.json" });
    expect(store.map.get("main")).toBe(handle);
    expect(onWrite).toHaveBeenCalledTimes(1);
  });

  it("does not call closing the picker a failure", async () => {
    const saver = createFileSaver({ id: "main", store: memoryHandles(), picker: async () => Promise.reject(new DOMException("closed", "AbortError")) });
    expect(await saver.choose("a.json", "{}")).toBe(false);
    expect(saver.state.status).toBe("off");
  });

  it("asks politely again in a new visit: needs-permission until the person presses the button", async () => {
    const handle = fakeHandle({ queryPermission: vi.fn(async () => "prompt") });
    const store = memoryHandles();
    await store.set("main", handle);
    const saver = createFileSaver({ id: "main", store, picker: vi.fn() });
    await saver.restore();
    expect(saver.state).toMatchObject({ status: "needs-permission", name: "resume.json" });
    expect(handle.requestPermission).not.toHaveBeenCalled();
    expect(await saver.allow("{B}")).toBe(true);
    expect(handle.requestPermission).toHaveBeenCalledTimes(1);
    expect(handle.writes).toEqual(["{B}"]);
    expect(saver.state.status).toBe("ok");
  });

  it("keeps waiting when the person says no", async () => {
    const handle = fakeHandle({ queryPermission: async () => "prompt", requestPermission: async () => "denied" });
    const store = memoryHandles();
    await store.set("main", handle);
    const saver = createFileSaver({ id: "main", store, picker: vi.fn() });
    await saver.restore();
    expect(await saver.allow("{}")).toBe(false);
    expect(saver.state.status).toBe("needs-permission");
    expect(handle.writes).toEqual([]);
  });

  it("shows a failed write in plain words and can try again", async () => {
    let broken = true;
    const handle = fakeHandle({
      createWritable: vi.fn(async () => {
        if (broken) throw new DOMException("gone", "NotFoundError");
        return { write: async () => {}, close: async () => {} };
      }),
    });
    const saver = createFileSaver({ id: "main", store: memoryHandles(), picker: async () => handle });
    expect(await saver.choose("a.json", "{}")).toBe(false);
    expect(saver.state).toMatchObject({ status: "failed", error: "the file has moved or been deleted" });
    broken = false;
    expect(await saver.write("{}")).toBe(true);
    expect(saver.state.status).toBe("ok");
  });

  it("stop forgets the file", async () => {
    const store = memoryHandles();
    const saver = createFileSaver({ id: "main", store, picker: async () => fakeHandle() });
    await saver.choose("a.json", "{}");
    await saver.stop();
    expect(saver.state.status).toBe("off");
    expect(store.map.size).toBe(0);
  });

  it("is only offered where the browser can do it", () => {
    expect(fileSaveSupported({})).toBe(false);
    expect(fileSaveSupported({ showSaveFilePicker() {} })).toBe(true);
  });

  it("writes again a moment after each change, one write for a burst of changes", async () => {
    vi.useFakeTimers();
    const handle = fakeHandle();
    const store = memoryHandles();
    const win = { showSaveFilePicker: vi.fn(async () => handle) };
    let text = "v1";
    const { result, rerender } = renderHook(({ version }) => useFileSave({ id: "main", version, read: () => ({ filename: "r.json", text }), win, store }), { initialProps: { version: 1 } });
    await act(async () => {
      await result.current.choose();
    });
    expect(handle.writes).toEqual(["v1"]);
    text = "v2";
    rerender({ version: 2 });
    text = "v3";
    rerender({ version: 3 });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(WRITE_DELAY - 100);
    });
    expect(handle.writes).toEqual(["v1"]);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(200);
    });
    expect(handle.writes).toEqual(["v1", "v3"]);
  });
});
