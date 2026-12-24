import { describe, expect, it } from "vitest";
import { browserStore } from "./browserStore";
import { LIMIT, emptyLog, record } from "./changelog";
import { undoStep } from "./changelogUndo";
import { BYTES, decode, encode, loadLog, pack, saveLog, unpack } from "./changelogStore";
import { MAIN_ID, deleteResume, eraseEverything, keyFor, logKey } from "./library";
import { emptyResume, normalizeResume } from "./model";

// A device's storage, and the pages that open it: a reload or another tab is another page on the same device.
// `room`: how many characters fit, keys and values together.
const device = (room = Infinity) => ({ data: new Map(), room });
function page(dev) {
  const used = (but) => [...dev.data].reduce((n, [k, v]) => (k === but ? n : n + k.length + v.length), 0);
  return {
    get length() {
      return dev.data.size;
    },
    key: (i) => [...dev.data.keys()][i] ?? null,
    getItem: (k) => (dev.data.has(k) ? dev.data.get(k) : null),
    setItem(k, v) {
      const text = String(v);
      if (used(k) + k.length + text.length > dev.room) throw new DOMException("full", "QuotaExceededError");
      dev.data.set(k, text);
    },
    removeItem: (k) => void dev.data.delete(k),
  };
}

const PHOTO = `data:image/png;base64,${"A".repeat(200_000)}`;
function base() {
  const r = emptyResume();
  r.info.name = "Ada Byron";
  r.info.photourl = PHOTO;
  r.experience = [
    { postname: "Engineer", company: "Ledgerline", from: "2021", to: "", expdesc: "Built the ledger\nCut costs 20%" },
    { postname: "Intern", company: "Acme", from: "2019", to: "2020", expdesc: "Wrote tests" },
  ];
  r.skills = ["Go", "SQL"];
  return normalizeResume(r);
}
const edit = (resume, fn) => {
  const r = structuredClone(resume);
  fn(r);
  return normalizeResume(r);
};
const person = { who: "person" };
const ai = { who: "ai" };

// A resume saved on `storage` with a log of three steps: an AI's, then two of the person's.
function history(storage) {
  const a = base();
  const b = edit(a, (r) => {
    r.info.name = "Ada Lovelace";
    r.experience[0].expdesc = "Built the ledger\nCut costs 35%";
  });
  const c = edit(b, (r) => (r.skills = ["Go", "SQL", "Rust"]));
  const d = edit(c, (r) => (r.experience[1].company = "Acme Corp"));
  let log = record(emptyLog(), a, b, ai, 0);
  log = record(log, b, c, person, 1);
  log = record(log, c, d, person, 2);
  browserStore(storage).save(keyFor(MAIN_ID), d);
  return { a, b, c, d, log };
}
// The log as a page that has just loaded reads it.
const reload = (dev, resume) => loadLog(MAIN_ID, resume, page(dev));

describe("packing a step", () => {
  it("keeps only the places that changed, and never the photo", () => {
    const a = base();
    const b = edit(a, (r) => {
      r.info.name = "Ada Lovelace";
      r.info.photourl = `data:image/png;base64,${"B".repeat(200_000)}`;
    });
    const packed = pack(a, b);
    expect(packed).toEqual({ o: { info: { o: { name: { b: "Ada Byron", a: "Ada Lovelace" } } } } });
    expect(JSON.stringify(encode(record(emptyLog(), a, b, ai))).length).toBeLessThan(200);
  });

  it("keeps a list's length and only the items that changed, and a list that grew whole", () => {
    const a = base();
    expect(pack(a, edit(a, (r) => (r.experience[1].company = "Acme Corp")))).toEqual({
      o: { experience: { n: 2, i: { 1: { o: { company: { b: "Acme", a: "Acme Corp" } } } } } },
    });
    const grown = edit(a, (r) => r.skills.push("Rust"));
    expect(pack(a, grown)).toEqual({ o: { skills: { b: ["Go", "SQL"], a: ["Go", "SQL", "Rust"] } } });
  });

  it("is rebuilt over the resume as it is now, the same on both sides where nothing changed", () => {
    const a = base();
    const b = edit(a, (r) => (r.experience[1].company = "Acme Corp"));
    const now = edit(b, (r) => (r.info.subtitle = "Engineer"));
    const [before, after] = unpack(pack(a, b), now);
    expect(before.info).toBe(now.info);
    expect(after.info).toBe(now.info);
    expect(before.experience[1].company).toBe("Acme");
    expect(after.experience[1].company).toBe("Acme Corp");
    expect(before.experience[0]).toBe(now.experience[0]);
  });
});

describe("the log across a reload", () => {
  it("survives a reload, and each step undoes as it did before: later edits stay", () => {
    const dev = device();
    const { b, d, log } = history(page(dev));
    const first = page(dev);
    loadLog(MAIN_ID, b, first);
    expect(saveLog(MAIN_ID, log, first)).toBe(true);

    const restored = reload(dev, d);
    expect(restored.next).toBe(log.next);
    expect(restored.steps.map((s) => [s.id, s.who, s.at])).toEqual(log.steps.map((s) => [s.id, s.who, s.at]));
    expect(restored.steps.map((s) => s.changes.map((c) => c.text))).toEqual(log.steps.map((s) => s.changes.map((c) => c.text)));
    // The AI's step: its name and bullet go back, the person's skills and company stay.
    const undone = undoStep(d, restored.steps[0]).resume;
    expect(undone.info.name).toBe("Ada Byron");
    expect(undone.experience[0].expdesc).toBe("Built the ledger\nCut costs 20%");
    expect(undone.skills).toEqual(["Go", "SQL", "Rust"]);
    expect(undone.experience[1].company).toBe("Acme Corp");
    expect(undone.info.photourl).toBe(PHOTO);
  });

  it("merges an undo after a reload exactly as before it, whatever was changed since", () => {
    const dev = device();
    const { d, log: three } = history(page(dev));
    // A fourth step adds an entry, so the steps before it changed a list that is longer now.
    const e = edit(d, (r) => r.experience.push({ postname: "Writer", company: "Notes", from: "2018", to: "2019", expdesc: "" }));
    const log = record(three, d, e, ai, 3);
    browserStore(page(dev)).save(keyFor(MAIN_ID), e);
    const first = page(dev);
    loadLog(MAIN_ID, d, first);
    saveLog(MAIN_ID, log, first);
    const restored = reload(dev, e);
    expect(restored.steps).toHaveLength(4);
    // Undo on the resume as saved, and as it might be later: edited elsewhere, edited again in the same
    // place, with a list grown, shrunk or back to its old length.
    const later = [
      e,
      edit(e, (r) => (r.info.subtitle = "Staff engineer")),
      edit(e, (r) => (r.info.name = "Ada King")),
      edit(e, (r) => (r.experience[0].expdesc = "Built the ledger\nCut costs 50%")),
      edit(e, (r) => r.experience.push({ postname: "Reader", company: "Books", from: "", to: "", expdesc: "" })),
      edit(e, (r) => r.experience.pop()),
      edit(e, (r) => r.experience.splice(0, 2)),
      edit(e, (r) => (r.skills = ["Go"])),
    ];
    for (const now of later) {
      log.steps.forEach((step, i) => expect(undoStep(now, restored.steps[i])).toEqual(undoStep(now, step)));
    }
  });

  it("reads a step whose list has fewer items now, and merges it as before", () => {
    const dev = device();
    const a = base();
    const b = edit(a, (r) => (r.experience[0].company = "Ledgerline Ltd"));
    const c = edit(b, (r) => (r.experience = []));
    let log = record(emptyLog(), a, b, ai, 0);
    log = record(log, b, c, person, 1);
    browserStore(page(dev)).save(keyFor(MAIN_ID), c);
    const first = page(dev);
    loadLog(MAIN_ID, c, first);
    saveLog(MAIN_ID, log, first);
    const restored = reload(dev, c);
    expect(restored.steps.map((s) => s.changes.map((x) => x.text))).toEqual(log.steps.map((s) => s.changes.map((x) => x.text)));
    for (const now of [c, edit(c, (r) => (r.experience = b.experience)), edit(c, (r) => (r.info.name = "Ada"))]) {
      log.steps.forEach((step, i) => expect(undoStep(now, restored.steps[i])).toEqual(undoStep(now, step)));
    }
  });

  it("undoes an undo after a reload, and records new steps after the restored ones", () => {
    const dev = device();
    const { d, log } = history(page(dev));
    const result = undoStep(d, log.steps[1]);
    const e = result.resume;
    const withUndo = record(log, d, e, { who: "person", undo: true, undoes: log.steps[1].id }, 3);
    browserStore(page(dev)).save(keyFor(MAIN_ID), e);
    const first = page(dev);
    loadLog(MAIN_ID, d, first);
    saveLog(MAIN_ID, withUndo, first);

    const restored = reload(dev, e);
    expect(restored.steps.at(-1)).toMatchObject({ undo: true, undoes: 2 });
    expect(undoStep(e, restored.steps.at(-1)).resume.skills).toEqual(["Go", "SQL", "Rust"]);
    const f = edit(e, (r) => (r.info.subtitle = "Engineer"));
    const more = record(restored, e, f, person, 4);
    expect(more.steps.at(-1).id).toBe(restored.next);
  });

  it("leaves the photo alone, and drops a step that changed only the photo", () => {
    const dev = device();
    const a = base();
    const b = edit(a, (r) => (r.info.photourl = `data:image/png;base64,${"B".repeat(1000)}`));
    const c = edit(b, (r) => {
      r.info.name = "Ada Lovelace";
      r.info.photourl = "";
    });
    let log = record(emptyLog(), a, b, person, 0);
    log = record(log, b, c, ai, 1);
    browserStore(page(dev)).save(keyFor(MAIN_ID), c);
    const first = page(dev);
    loadLog(MAIN_ID, a, first);
    saveLog(MAIN_ID, log, first);
    expect(dev.data.get(logKey(MAIN_ID))).not.toContain("data:image");

    const restored = reload(dev, c);
    expect(restored.steps.map((s) => s.id)).toEqual([2]);
    const undone = undoStep(c, restored.steps[0]).resume;
    expect(undone.info.name).toBe("Ada Byron");
    expect(undone.info.photourl).toBe("");
  });

  it("keeps the newest steps that fit, the oldest dropped first", () => {
    let log = emptyLog();
    let r = base();
    for (let i = 0; i < LIMIT + 5; i++) {
      const next = edit(r, (x) => (x.info.userdesc = `${"words ".repeat(200)}${i}`));
      log = record(log, r, next, ai, i);
      r = next;
    }
    const all = encode(log);
    expect(all.steps).toHaveLength(LIMIT);
    expect(all.steps.at(-1).id).toBe(LIMIT + 5);
    const small = encode(log, 5000);
    expect(JSON.stringify(small).length).toBeLessThan(5100);
    expect(small.steps.map((s) => s.id)).toEqual(all.steps.slice(-small.steps.length).map((s) => s.id));
    expect(small.steps.length).toBeGreaterThan(0);
    expect(BYTES).toBeLessThanOrEqual(256 * 1024);
  });

  it("loads old saved data with no log, and a log it cannot read, as an empty log", () => {
    const dev = device();
    const { d } = history(page(dev));
    expect(reload(dev, d)).toEqual(emptyLog());
    for (const text of ["{broken", "null", '{"v":2,"steps":[]}', '{"v":1,"steps":"x"}']) {
      dev.data.set(logKey(MAIN_ID), text);
      expect(reload(dev, d)).toEqual(emptyLog());
    }
    // One step it cannot read is left out; the others load.
    const { log } = history(page(dev));
    const kept = encode(log);
    kept.steps.splice(1, 0, { id: 2.5, who: "ai", d: {} }, { id: 9, d: { o: { experience: { n: -1, i: {} } } } });
    expect(decode(kept, d).steps.map((s) => s.id)).toEqual([1, 2, 3]);
    expect(decode(kept, d).next).toBe(log.next);
  });
});

describe("keeping the log in this browser", () => {
  it("gives way to the resume: a save that finds the device full removes the log and goes through", () => {
    const dev = device(base().info.photourl.length + 60_000);
    const storage = page(dev);
    const { d, log } = history(storage);
    loadLog(MAIN_ID, d, storage);
    expect(saveLog(MAIN_ID, log, storage)).toBe(true);
    // A bigger resume no longer fits beside the log: the resume is saved, and the log goes.
    const bigger = { ...d, info: { ...d.info, userdesc: "x".repeat(dev.room - JSON.stringify(d).length - 200) } };
    expect(browserStore(storage).save(keyFor(MAIN_ID), bigger).ok).toBe(true);
    expect(dev.data.has(logKey(MAIN_ID))).toBe(false);
    expect(JSON.parse(dev.data.get(keyFor(MAIN_ID))).info.userdesc).toBe(bigger.info.userdesc);
  });

  it("trims a log that does not fit, oldest first, removes it when nothing fits, and never touches the resume", () => {
    const dev = device();
    const storage = page(dev);
    const { d, log } = history(storage);
    loadLog(MAIN_ID, d, storage);
    const resumeText = dev.data.get(keyFor(MAIN_ID));
    const full = JSON.stringify(encode(log)).length;
    dev.room = resumeText.length + keyFor(MAIN_ID).length + logKey(MAIN_ID).length + full - 1;
    expect(saveLog(MAIN_ID, log, storage)).toBe(true);
    const trimmed = JSON.parse(dev.data.get(logKey(MAIN_ID)));
    expect(trimmed.steps.map((s) => s.id)).toEqual([3]);
    dev.room = resumeText.length + keyFor(MAIN_ID).length + 5;
    expect(saveLog(MAIN_ID, log, storage)).toBe(false);
    expect(dev.data.has(logKey(MAIN_ID))).toBe(false);
    expect(dev.data.get(keyFor(MAIN_ID))).toBe(resumeText);
  });

  it("writes again a log that was removed to make room", () => {
    const dev = device();
    const storage = page(dev);
    const { d, log } = history(storage);
    loadLog(MAIN_ID, d, storage);
    saveLog(MAIN_ID, log, storage);
    dev.data.delete(logKey(MAIN_ID));
    expect(saveLog(MAIN_ID, log, storage)).toBe(true);
    expect(JSON.parse(dev.data.get(logKey(MAIN_ID))).steps).toHaveLength(3);
  });

  it("never writes over another tab's log; the tab reads it again the next time the resume opens", () => {
    const dev = device();
    const { d, log } = history(page(dev));
    const [one, two] = [page(dev), page(dev)];
    loadLog(MAIN_ID, d, one);
    loadLog(MAIN_ID, d, two);
    expect(saveLog(MAIN_ID, log, one)).toBe(true);
    const ones = dev.data.get(logKey(MAIN_ID));
    const shorter = { steps: log.steps.slice(0, 1), next: 2 };
    expect(saveLog(MAIN_ID, shorter, two)).toBe(false);
    expect(saveLog(MAIN_ID, shorter, two)).toBe(false);
    expect(dev.data.get(logKey(MAIN_ID))).toBe(ones);
    // The first tab goes on saving over its own copy.
    expect(saveLog(MAIN_ID, log, one)).toBe(true);
    // Opened again, the second tab has the first tab's log, and saves over it.
    expect(loadLog(MAIN_ID, d, two).steps).toHaveLength(3);
    expect(saveLog(MAIN_ID, shorter, two)).toBe(true);
  });

  it("writes nothing for a resume that is not saved, and never brings back a deleted resume's log", () => {
    const dev = device();
    const storage = page(dev);
    const { d, log } = history(page(device()));
    loadLog(MAIN_ID, d, storage);
    expect(saveLog(MAIN_ID, log, storage)).toBe(false);
    expect(dev.data.size).toBe(0);
    // Nor before the page has read the log.
    browserStore(storage).save(keyFor("b2"), d);
    expect(saveLog("b2", log, storage)).toBe(false);
    expect(dev.data.has(logKey("b2"))).toBe(false);
  });

  it("is removed with its resume, and by erasing everything", () => {
    const dev = device();
    const storage = page(dev);
    const { d, log } = history(storage);
    browserStore(storage).save(keyFor("b2"), d);
    for (const id of [MAIN_ID, "b2"]) {
      loadLog(id, d, storage);
      saveLog(id, log, storage);
    }
    const index = { active: "b2", items: [{ id: MAIN_ID, name: "" }, { id: "b2", name: "" }] };
    deleteResume(index, "b2", storage);
    expect(dev.data.has(logKey("b2"))).toBe(false);
    expect(dev.data.has(logKey(MAIN_ID))).toBe(true);
    // A write still on its way for the deleted resume does not bring its log back.
    expect(saveLog("b2", log, storage)).toBe(false);
    expect(dev.data.has(logKey("b2"))).toBe(false);
    dev.data.set("other-site-thing", "x");
    eraseEverything(storage, page(device()));
    expect([...dev.data.keys()]).toEqual(["other-site-thing"]);
  });
});
