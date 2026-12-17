import { beforeEach, describe, expect, it } from "vitest";
import {
  BACKUP_FORMAT, INDEX_KEY, MAIN_ID, backupFile, consumeHandoff, describe as describeResume, jsonResumeFile, plainTextFile, wordSource, loadReview, reviewKey, createResume, deleteResume, deleteResumeWithUndo, checkDismissedKey, eraseEverything, undeleteResume, importResume, keyFor, loadIndex, parseBackup, renameResume,
} from "./library";
import { STORAGE_KEY, saveResume, emptyResume, loadResume } from "./model";

beforeEach(() => localStorage.clear());

describe("resume library", () => {
  it("starts with the existing resume as the first one, under the original key", () => {
    expect(loadIndex(localStorage)).toEqual({ active: MAIN_ID, items: [{ id: MAIN_ID, name: "" }] });
    expect(keyFor(MAIN_ID)).toBe(STORAGE_KEY);
  });

  it("repairs a broken index", () => {
    localStorage.setItem(INDEX_KEY, JSON.stringify({ active: "gone", items: [{ id: "a b" }, { id: "x" }, { id: "x" }, 5] }));
    expect(loadIndex(localStorage)).toEqual({ active: "x", items: [{ id: "x", name: "" }] });
    localStorage.setItem(INDEX_KEY, "not json");
    expect(loadIndex(localStorage).items).toHaveLength(1);
  });

  it("duplicates a resume's content and deletes only its own key", () => {
    saveResume({ ...emptyResume(), info: { ...emptyResume().info, name: "Jane" } }, localStorage);
    const next = createResume(loadIndex(localStorage), { from: MAIN_ID, name: "Copy" }, localStorage);
    expect(next.items).toHaveLength(2);
    expect(loadResume(localStorage, keyFor(next.active)).info.name).toBe("Jane");
    const after = deleteResume(next, next.active, localStorage);
    expect(after).toEqual({ active: MAIN_ID, items: [{ id: MAIN_ID, name: "" }] });
    expect(localStorage.getItem(keyFor(next.active))).toBeNull();
    expect(loadResume(localStorage).info.name).toBe("Jane");
  });

  it("deleting a resume also removes its put-away hints, and undo brings them back", () => {
    saveResume({ ...emptyResume(), info: { ...emptyResume().info, name: "Jane" } }, localStorage);
    const index = createResume(loadIndex(localStorage), { from: MAIN_ID, name: "Copy" }, localStorage);
    const copy = index.items[1];
    localStorage.setItem(checkDismissedKey(copy.id), '["a hint"]');
    const { index: after, deleted } = deleteResumeWithUndo(index, copy.id, localStorage);
    expect(localStorage.getItem(checkDismissedKey(copy.id))).toBeNull();
    undeleteResume(after, deleted, localStorage);
    expect(localStorage.getItem(checkDismissedKey(copy.id))).toBe('["a hint"]');
  });

  it("erases everything this site keeps in the browser and nothing else", () => {
    saveResume({ ...emptyResume(), info: { ...emptyResume().info, name: "Jane" } }, localStorage);
    createResume(loadIndex(localStorage), { from: MAIN_ID, name: "Copy" }, localStorage);
    for (const key of ["jobs:v1", "shortlist:theme", "shortlist:review:main", "shortlist:check:dismissed:main", "shortlist:moved-in", "shortlist:backup:at", "shortlist:live-probe", "exp", "activeColor"]) localStorage.setItem(key, "x");
    sessionStorage.setItem("shortlist:live:resume:v2", "{}");
    localStorage.setItem("other-site-thing", "keep");
    eraseEverything(localStorage, sessionStorage);
    expect(Object.keys(localStorage)).toEqual(["other-site-thing"]);
    expect(sessionStorage.length).toBe(0);
  });

  it("deleting the only resume leaves a blank one", () => {
    saveResume(emptyResume(), localStorage);
    const after = deleteResume(loadIndex(localStorage), MAIN_ID, localStorage);
    expect(after.items).toEqual([{ id: MAIN_ID, name: "" }]);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("puts a deleted resume back where it was, with its name and content", () => {
    saveResume({ ...emptyResume(), info: { ...emptyResume().info, name: "Jane" } }, localStorage);
    let index = createResume(loadIndex(localStorage), { from: MAIN_ID, name: "Copy" }, localStorage);
    index = createResume({ ...index, active: MAIN_ID }, { name: "Third" }, localStorage);
    const copy = index.items[1];
    const { index: after, deleted } = deleteResumeWithUndo({ ...index, active: copy.id }, copy.id, localStorage);
    expect(after.items.map((i) => i.name)).toEqual(["", "Third"]);
    const back = undeleteResume(after, deleted, localStorage);
    expect(back).toEqual({ active: copy.id, items: index.items });
    expect(loadResume(localStorage, keyFor(copy.id)).info.name).toBe("Jane");
  });

  it("undoing the delete of the last resume drops the blank one put in its place, unless it was used", () => {
    let index = createResume(loadIndex(localStorage), { name: "Only" }, localStorage);
    saveResume({ ...emptyResume(), info: { ...emptyResume().info, name: "Jane" } }, localStorage, keyFor(index.active));
    index = deleteResume(index, MAIN_ID, localStorage);
    const { index: after, deleted } = deleteResumeWithUndo(index, index.active, localStorage);
    expect(after.items).toEqual([{ id: MAIN_ID, name: "" }]);
    saveResume(emptyResume(), localStorage); // the blank resume's editor saves it on opening
    expect(undeleteResume(after, deleted, localStorage).items).toEqual([deleted.item]);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();

    const again = deleteResumeWithUndo(undeleteResume(after, deleted, localStorage), deleted.item.id, localStorage);
    saveResume({ ...emptyResume(), info: { ...emptyResume().info, name: "New start" } }, localStorage);
    expect(undeleteResume(again.index, again.deleted, localStorage).items.map((i) => i.id)).toEqual([deleted.item.id, MAIN_ID]);
  });
});

describe("backup files", () => {
  it("round-trips a resume through a backup file into a new resume", () => {
    saveResume({ ...emptyResume(), mode: "developer", info: { ...emptyResume().info, name: "Jane Doe" } }, localStorage);
    const index = renameResume(loadIndex(localStorage), MAIN_ID, "Backend");
    const { filename, text } = backupFile(MAIN_ID, "Backend", localStorage);
    expect(filename).toBe("backend.json");
    const next = importResume(index, parseBackup(text), localStorage);
    expect(next.items).toHaveLength(2);
    expect(next.items[1].name).toBe("Backend");
    const imported = loadResume(localStorage, keyFor(next.active));
    expect(imported.info.name).toBe("Jane Doe");
    expect(imported.mode).toBe("developer");
  });

  it("keeps the start-on-a-new-page choices through a backup", () => {
    const sections = { ...emptyResume().sections, newPage: ["education"] };
    saveResume({ ...emptyResume(), skills: ["Go"], sections }, localStorage);
    const { text } = backupFile(MAIN_ID, "Mine", localStorage);
    const next = importResume(loadIndex(localStorage), parseBackup(text), localStorage);
    expect(loadResume(localStorage, keyFor(next.active)).sections.newPage).toEqual(["education"]);
  });

  it("accepts a bare resume object and cleans it", () => {
    const { resume } = parseBackup(JSON.stringify({ info: { name: "Sam", evil: "<script>" }, skills: ["Go", 3] }));
    expect(resume.info.name).toBe("Sam");
    expect(resume.info.evil).toBeUndefined();
    expect(resume.skills).toEqual(["Go"]);
  });

  it("explains why a file can't be used", () => {
    expect(() => parseBackup("nope")).toThrow(/isn't valid JSON/);
    expect(() => parseBackup("[1,2]")).toThrow(/isn't a resume backup/);
    expect(() => parseBackup(JSON.stringify({ format: "custom-resume-generator", resume: {} }))).toThrow(/no resume content/);
  });
});

// While the last write failed, the stored copy is behind what is on screen:
// everything made from a resume takes the one on screen when it is given.
describe("a resume that could not be saved", () => {
  const onScreen = () => ({ ...emptyResume(), info: { ...emptyResume().info, name: "Jane Doe EDITED" } });
  beforeEach(() => saveResume({ ...emptyResume(), info: { ...emptyResume().info, name: "Jane Doe" } }, localStorage));

  it("is what the backup, JSON Resume, text and Word files are made from", () => {
    expect(JSON.parse(backupFile(MAIN_ID, "", localStorage, onScreen()).text).resume.info.name).toBe("Jane Doe EDITED");
    expect(backupFile(MAIN_ID, "", localStorage, onScreen()).filename).toBe("jane-doe-edited.json");
    expect(JSON.parse(jsonResumeFile(MAIN_ID, "", localStorage, onScreen()).text).basics.name).toBe("Jane Doe EDITED");
    expect(plainTextFile(MAIN_ID, "", localStorage, onScreen()).text).toMatch(/^Jane Doe EDITED\n/);
    expect(wordSource(MAIN_ID, "", localStorage, onScreen()).resume.info.name).toBe("Jane Doe EDITED");
    expect(wordSource(MAIN_ID, "", localStorage, onScreen()).filename).toBe("jane-doe-edited.docx");
  });

  it("still reads the stored copy when none is given", () => {
    expect(JSON.parse(backupFile(MAIN_ID, "", localStorage).text).resume.info.name).toBe("Jane Doe");
    expect(describeResume({ id: MAIN_ID, name: "" }, localStorage).title).toBe("Jane Doe");
  });

  it("is what a duplicate is copied from, and what it is called after", () => {
    const next = createResume(loadIndex(localStorage), { from: MAIN_ID, name: "Copy", resume: onScreen() }, localStorage);
    expect(loadResume(localStorage, keyFor(next.active)).info.name).toBe("Jane Doe EDITED");
    expect(describeResume({ id: MAIN_ID, name: "" }, localStorage, onScreen()).title).toBe("Jane Doe EDITED");
  });

  it("makes no duplicate, and says so by returning the index it was given, when storage has no room", () => {
    const index = loadIndex(localStorage);
    const real = Storage.prototype.setItem;
    Storage.prototype.setItem = () => {
      throw new Error("QuotaExceededError");
    };
    try {
      expect(createResume(index, { from: MAIN_ID, resume: onScreen() }, localStorage)).toBe(index);
    } finally {
      Storage.prototype.setItem = real;
    }
  });
});

it("names an unnamed import so it can't be confused with the original", () => {
  const next = importResume(loadIndex(localStorage), parseBackup(JSON.stringify({ info: { name: "Jane" } })), localStorage);
  expect(next.items[1].name).toBe("Jane (imported)");
});

it("backups saved under the old name still import", () => {
  const old = { format: "custom-resume-generator", version: 1, name: "Old file", resume: { info: { name: "Sam Lee" } } };
  const { resume, name } = parseBackup(JSON.stringify(old));
  expect(resume.info.name).toBe("Sam Lee");
  expect(name).toBe("Old file");
});

it("new backups use the original format id", () => {
  expect(BACKUP_FORMAT).toBe("shortlist");
});

describe("consumeHandoff (gleamcv open)", () => {
  const backup = JSON.stringify({ format: "shortlist", version: 1, name: "From CLI", resume: { info: { name: "Ada" } } });

  it("imports the file as a new, active resume", () => {
    const index = consumeHandoff({ id: "run-1", text: backup }, localStorage);
    expect(index.items).toHaveLength(2);
    expect(index.items[1].name).toBe("From CLI");
    expect(loadIndex(localStorage).active).toBe(index.items[1].id);
    expect(loadResume(localStorage, keyFor(index.active)).info.name).toBe("Ada");
  });

  it("imports each hand-off once, so a reload doesn't add a copy", () => {
    consumeHandoff({ id: "run-1", text: backup }, localStorage);
    expect(consumeHandoff({ id: "run-1", text: backup }, localStorage)).toBeNull();
    expect(loadIndex(localStorage).items).toHaveLength(2);
    expect(consumeHandoff({ id: "run-2", text: backup }, localStorage).items).toHaveLength(3);
  });

  it("ignores anything that isn't a hand-off and rejects bad files", () => {
    expect(consumeHandoff(undefined, localStorage)).toBeNull();
    expect(consumeHandoff({ id: 1, text: backup }, localStorage)).toBeNull();
    expect(() => consumeHandoff({ id: "x", text: "{" }, localStorage)).toThrow(/valid JSON/);
  });

  it("keeps the previous version beside the new resume for review", () => {
    const before = JSON.stringify({ format: "shortlist", version: 1, name: "", resume: { info: { name: "Ad" } } });
    const index = consumeHandoff({ id: "run-r", text: backup, before }, localStorage);
    const review = loadReview(index.active, localStorage);
    expect(review.before.info.name).toBe("Ad");
    expect(review.kept).toEqual([]);
  });

  it("opens as before with no review when there is no before, or it can't be read", () => {
    const a = consumeHandoff({ id: "run-a", text: backup }, localStorage);
    expect(loadReview(a.active, localStorage)).toBeNull();
    const b = consumeHandoff({ id: "run-b", text: backup, before: "{" }, localStorage);
    expect(loadReview(b.active, localStorage)).toBeNull();
    expect(loadResume(localStorage, keyFor(b.active)).info.name).toBe("Ada");
  });

  it("drops the review with its resume, and brings it back on undo", () => {
    const before = JSON.stringify({ info: { name: "Ad" } });
    const index = consumeHandoff({ id: "run-d", text: backup, before }, localStorage);
    const { index: next, deleted } = deleteResumeWithUndo(index, index.active, localStorage);
    expect(localStorage.getItem(reviewKey(index.active))).toBeNull();
    undeleteResume(next, deleted, localStorage);
    expect(loadReview(index.active, localStorage).before.info.name).toBe("Ad");
  });
});

describe("hostile files", () => {
  const wrap = (resume) => JSON.stringify({ format: "shortlist", version: 1, resume });

  it("reads a file that starts with a byte-order mark", () => {
    expect(parseBackup("\uFEFF" + wrap({ info: { name: "Ana" } })).resume.info.name).toBe("Ana");
  });

  it("survives a skills list nested thousands of levels deep", () => {
    const deep = `${"[".repeat(20000)}"x"${"]".repeat(20000)}`; // built as text: JSON.stringify would overflow too
    expect(parseBackup(`{"format":"shortlist","resume":{"info":{"name":"A"},"skills":${deep}}}`).resume.skills).toEqual([]);
  });

  it("doesn't let __proto__ or constructor keys reach Object.prototype", () => {
    parseBackup('{"format":"shortlist","resume":{"__proto__":{"polluted":1},"info":{"__proto__":{"x":1},"name":"A"},"constructor":{"prototype":{"y":1}}}}');
    expect({}.polluted ?? {}.x ?? {}.y).toBeUndefined();
  });
});

describe("backup names", () => {
  it("keeps at most 200 characters of a backup's name", async () => {
    const { parseBackup } = await import("./library");
    const file = JSON.stringify({ format: "shortlist", version: 1, name: "n".repeat(500), resume: { info: { name: "Ada" } } });
    expect(parseBackup(file).name).toHaveLength(200);
  });
});
