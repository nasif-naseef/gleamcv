import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LOG_PREFIX, browserStore } from "./browserStore";
import { LEGACY_KEYS, STORAGE_KEY, loadResume, normalizeResume, readResume, saveResume } from "./model";
import { JOBS_KEY, loadJobs, normalizeJobs, readJobs, saveJobs } from "./jobs";
import { INDEX_KEY, keyFor, loadIndex, parseBackup } from "./library";

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

const fakeWindow = (storage) => Object.assign(new EventTarget(), { localStorage: storage });
const storageEvent = (win, init) => win.dispatchEvent(Object.assign(new Event("storage"), { storageArea: win.localStorage, ...init }));

describe("the browser's store", () => {
  it("loads a key's value with its saved text as the version, and null when nothing is saved", () => {
    const store = browserStore(localStorage);
    expect(store.load("k")).toBeNull();
    localStorage.setItem("k", '{"a":1}');
    expect(store.load("k")).toMatchObject({ value: { a: 1 }, version: '{"a":1}' });
  });

  it("loads text that is not JSON as no value, keeping the text as its version", () => {
    localStorage.setItem("k", "{broken");
    const copy = browserStore(localStorage).load("k");
    expect(copy.value).toBeUndefined();
    expect(copy.version).toBe("{broken");
  });

  it("saves a value as its JSON text, and answers the new version", () => {
    const store = browserStore(localStorage);
    expect(store.save("k", { a: 1 })).toEqual({ ok: true, version: '{"a":1}' });
    expect(localStorage.getItem("k")).toBe('{"a":1}');
  });

  it("saves over the version it is given, and refuses a save over another without writing", () => {
    const store = browserStore(localStorage);
    const { version } = store.save("k", { a: 1 });
    expect(store.save("k", { a: 2 }, { version }).ok).toBe(true);
    const answer = store.save("k", { a: 3 }, { version });
    expect(answer).toEqual({ ok: false, stale: { version: '{"a":2}', value: { a: 2 } } });
    expect(localStorage.getItem("k")).toBe('{"a":2}');
    // Expecting nothing there, but something is.
    expect(store.save("k", { a: 4 }, { version: null }).ok).toBe(false);
    expect(localStorage.getItem("k")).toBe('{"a":2}');
  });

  it("lets a save through when the copy saved since is the very same text", () => {
    const store = browserStore(localStorage);
    localStorage.setItem("k", '{"a":2}');
    expect(store.save("k", { a: 2 }, { version: '{"a":1}' })).toEqual({ ok: true, version: '{"a":2}' });
  });

  it("says when storage is full, and does not throw", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    const answer = browserStore(localStorage).save("k", { a: 1 });
    expect(answer.ok).toBe(false);
    expect(answer.error).toBeInstanceOf(DOMException);
  });

  it("makes room for a save by removing the change logs, and never for a change log", () => {
    // A device with room for 60 characters, keys and values together.
    const data = new Map();
    const used = (but) => [...data].reduce((n, [k, v]) => (k === but ? n : n + k.length + v.length), 0);
    const small = {
      get length() {
        return data.size;
      },
      key: (i) => [...data.keys()][i] ?? null,
      getItem: (k) => data.get(k) ?? null,
      setItem(k, v) {
        if (used(k) + k.length + v.length > 60) throw new DOMException("full", "QuotaExceededError");
        data.set(k, v);
      },
      removeItem: (k) => void data.delete(k),
    };
    const store = browserStore(small, fakeWindow(small));
    store.save("other", "x".repeat(10));
    store.save(`${LOG_PREFIX}b2`, [1, 2, 3]);
    // A change log that does not fit removes nothing.
    expect(store.save(`${LOG_PREFIX}c3`, "y".repeat(30)).ok).toBe(false);
    expect(data.has(`${LOG_PREFIX}b2`)).toBe(true);
    // Anything else that does not fit removes the change logs, and is saved.
    expect(store.save("resume:v2", "z".repeat(20))).toEqual({ ok: true, version: JSON.stringify("z".repeat(20)) });
    expect([...data.keys()]).toEqual(["other", "resume:v2"]);
    // With no change log left to remove, the answer is still "full".
    const answer = store.save("resume:v2", "z".repeat(60));
    expect(answer.ok).toBe(false);
    expect(answer.error).toBeInstanceOf(DOMException);
  });

  it("reads blocked storage as empty", () => {
    const blocked = {
      getItem: () => {
        throw new DOMException("denied", "SecurityError");
      },
      get length() {
        throw new DOMException("denied", "SecurityError");
      },
    };
    const store = browserStore(blocked, fakeWindow(blocked));
    expect(store.load("k")).toBeNull();
    expect(store.list()).toEqual([]);
    expect(store.watch("k", () => {})).toBeTypeOf("function");
  });

  it("lists its keys", () => {
    localStorage.setItem("a", "1");
    localStorage.setItem("b", "2");
    expect(browserStore(localStorage).list().sort()).toEqual(["a", "b"]);
  });

  it("hears another tab's saves of one key, and a clear, until it stops", () => {
    const win = fakeWindow({});
    const heard = vi.fn();
    const stop = browserStore(win.localStorage, win).watch("k", heard);
    storageEvent(win, { key: "other", newValue: "1" });
    storageEvent(win, { key: "k", newValue: "1", storageArea: {} }); // session storage
    expect(heard).not.toHaveBeenCalled();
    storageEvent(win, { key: "k", newValue: '{"a":1}' });
    expect(heard).toHaveBeenLastCalledWith(expect.objectContaining({ version: '{"a":1}', value: { a: 1 } }));
    storageEvent(win, { key: "k", newValue: null });
    expect(heard).toHaveBeenLastCalledWith(null);
    storageEvent(win, { key: null, newValue: null });
    expect(heard).toHaveBeenCalledTimes(3);
    stop();
    storageEvent(win, { key: "k", newValue: "2" });
    expect(heard).toHaveBeenCalledTimes(3);
  });
});

// Data saved before the store existed must open, and save, as it did: same keys, same text.
describe("data saved before the storage interface", () => {
  const older = {
    info: { name: "Maya Okafor", email: "maya@example.com", subtitle: "Product designer" },
    experience: [{ postname: "Designer", company: "Ledgerline", from: "2021", to: "Now", expdesc: "Shipped the ledger.\nLed reviews." }],
    skills: ["Figma", "Research"],
    mode: "professional",
    theme: { template: "auto", primary: "#1d4ed8" },
  };
  const jobs = [{ id: "j1", company: "Acme", status: "applied", role: "Designer" }];

  const seedOlder = () => {
    const texts = {
      [STORAGE_KEY]: JSON.stringify(older),
      [`${STORAGE_KEY}:k3j9x2ab`]: JSON.stringify({ ...older, info: { ...older.info, name: "Second" } }),
      [INDEX_KEY]: JSON.stringify({ active: "k3j9x2ab", items: [{ id: "main", name: "" }, { id: "k3j9x2ab", name: "Second" }] }),
      [JOBS_KEY]: JSON.stringify(jobs),
    };
    for (const [key, text] of Object.entries(texts)) localStorage.setItem(key, text);
    return texts;
  };
  const snapshot = () => Object.fromEntries(browserStore(localStorage).list().map((key) => [key, localStorage.getItem(key)]));

  it("loads every resume, the list of resumes and the applications unchanged, and reading writes nothing", () => {
    const texts = seedOlder();
    expect(readResume(localStorage, STORAGE_KEY)).toEqual({ value: normalizeResume(older), version: texts[STORAGE_KEY] });
    expect(loadResume(localStorage, keyFor("k3j9x2ab")).info.name).toBe("Second");
    expect(loadResume(localStorage).experience[0]).toMatchObject({ company: "Ledgerline", expdesc: "Shipped the ledger.\nLed reviews." });
    expect(loadResume(localStorage).skills).toEqual(["Figma", "Research"]);
    expect(loadIndex(localStorage)).toEqual({ active: "k3j9x2ab", items: [{ id: "main", name: "" }, { id: "k3j9x2ab", name: "Second" }] });
    expect(readJobs(localStorage)).toEqual({ value: normalizeJobs(jobs), version: texts[JOBS_KEY] });
    expect(loadJobs(localStorage)).toEqual(normalizeJobs(jobs));
    expect(snapshot()).toEqual(texts);
  });

  it("saves back under the same keys, as plain JSON text, over the copy that was read", () => {
    const texts = seedOlder();
    const { value: resume, version } = readResume(localStorage, STORAGE_KEY);
    const edited = { ...resume, info: { ...resume.info, name: "Maya O." } };
    expect(browserStore(localStorage).save(STORAGE_KEY, edited, { version }).ok).toBe(true);
    expect(localStorage.getItem(STORAGE_KEY)).toBe(JSON.stringify(edited));
    expect(saveJobs(normalizeJobs(jobs), localStorage)).toBe(true);
    expect(JSON.parse(localStorage.getItem(JOBS_KEY))).toEqual(normalizeJobs(jobs));
    expect(Object.keys(snapshot()).sort()).toEqual(Object.keys(texts).sort());
    expect(saveResume(edited, localStorage, keyFor("k3j9x2ab"))).toBe(true);
    expect(loadResume(localStorage, keyFor("k3j9x2ab")).info.name).toBe("Maya O.");
  });

  it("still moves the first version's keys into the first resume, with nothing saved to expect", () => {
    localStorage.setItem("name", "Old Format");
    localStorage.setItem("skills", JSON.stringify(["Go"]));
    const { value: resume, version } = readResume(localStorage, STORAGE_KEY);
    expect(resume.info.name).toBe("Old Format");
    expect(resume.skills).toEqual(["Go"]);
    expect(version).toBeNull();
    expect(LEGACY_KEYS).toContain("skills");
    expect(browserStore(localStorage).save(STORAGE_KEY, resume, { version }).ok).toBe(true);
  });

  it("keeps a saved resume that is not JSON until the person's first save replaces it, as before", () => {
    localStorage.setItem(STORAGE_KEY, "{broken");
    const { value: resume, version } = readResume(localStorage, STORAGE_KEY);
    expect(resume.info.name).toBe("");
    expect(version).toBe("{broken");
    expect(localStorage.getItem(STORAGE_KEY)).toBe("{broken");
  });

  it("still imports a backup file written before", () => {
    const file = JSON.stringify({ format: "shortlist", version: 1, exportedAt: "2026-01-01T00:00:00.000Z", name: "Maya", resume: older });
    expect(parseBackup(file).resume.info.name).toBe("Maya Okafor");
    const legacy = JSON.stringify({ format: "custom-resume-generator", version: 1, resume: older });
    expect(parseBackup(legacy).resume.info.name).toBe("Maya Okafor");
  });
});
