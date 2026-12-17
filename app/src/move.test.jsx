import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { EDITOR_URL, LANDING_ORIGIN, OLD_HOMES } from "./site";
import { MAX_MOVE_URL, MOVED_IN_KEY, MOVED_KEY, answerMove, backupFiles, clearOldCopy, forwardRoute, moveAway, movePayload, moveUrl, movedNotice, oldPath, pendingMove, readMoveHash, receiveMove, takeMove } from "./move";
import { INDEX_KEY, keyFor, loadIndex, saveIndex } from "./resume/library";
import { STORAGE_KEY, emptyResume, loadResume, saveResume } from "./resume/model";
import { JOBS_KEY, loadJobs } from "./resume/jobs";
// A Storage-like object per address: each origin keeps its own resumes.
function memory() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}
const named = (name) => ({ ...emptyResume(), info: { ...emptyResume().info, name } });
const at = (href) => {
  const url = new URL(href);
  return { origin: url.origin, href: url.href, hash: url.hash, pathname: url.pathname, search: url.search };
};
const PAGES = `${LANDING_ORIGIN}/shortlist-resume/`;
const WORKER = `${OLD_HOMES[1].origin}/`;

beforeEach(() => localStorage.clear());

describe("GitHub Pages forwards to the one home, and carries saved resumes along", () => {
  it("sends share links and visitors with nothing saved on, and offers the rest their resumes", () => {
    const storage = memory();
    expect(forwardRoute(at(`${EDITOR_URL}#r=abc`), storage)).toBeNull();
    expect(forwardRoute(at("http://localhost:4173/"), storage)).toBeNull();
    expect(forwardRoute(at(`${PAGES}#r=abc`), storage)).toEqual({ to: "go", url: `${EDITOR_URL}#r=abc` });
    // Nothing saved: the same page on the home address (the old pages keep their paths).
    expect(forwardRoute(at(PAGES), storage)).toEqual({ to: "go", url: EDITOR_URL });
    expect(forwardRoute(at(`${PAGES}welcome/`), storage)).toEqual({ to: "go", url: `${EDITOR_URL}welcome/` });
    expect(forwardRoute(at(`${PAGES}welcome/privacy.html?x=1`), storage)).toEqual({ to: "go", url: `${EDITOR_URL}welcome/privacy.html?x=1` });
    expect(forwardRoute(at(`${PAGES}index.html`), storage)).toEqual({ to: "go", url: EDITOR_URL });
    // Resumes saved here: carried over, and offered again on every later visit.
    saveResume(named("Ada"), storage);
    expect(forwardRoute(at(PAGES), storage)).toEqual({ to: "move" });
    expect(forwardRoute(at(`${PAGES}welcome/`), storage)).toEqual({ to: "move" });
    expect(forwardRoute(at(`${PAGES}#r=abc`), storage)).toEqual({ to: "go", url: `${EDITOR_URL}#r=abc` });
    storage.setItem(MOVED_KEY, "2026-12-16T10:00:00.000Z");
    expect(forwardRoute(at(PAGES), storage)).toEqual({ to: "ask" });
  });

  it("forwards the Worker's own old address the same way, from its root folder", () => {
    const storage = memory();
    expect(forwardRoute(at(`${WORKER}#r=abc`), storage)).toEqual({ to: "go", url: `${EDITOR_URL}#r=abc` });
    expect(forwardRoute(at(WORKER), storage)).toEqual({ to: "go", url: EDITOR_URL });
    expect(forwardRoute(at(`${WORKER}welcome/`), storage)).toEqual({ to: "go", url: `${EDITOR_URL}welcome/` });
    expect(forwardRoute(at(`${WORKER}welcome/privacy.html`), storage)).toEqual({ to: "go", url: `${EDITOR_URL}welcome/privacy.html` });
    expect(forwardRoute(at(`${WORKER}index.html`), storage)).toEqual({ to: "go", url: EDITOR_URL });
    // A path with the GitHub folder in it means nothing here, and the folder is not stripped there.
    expect(forwardRoute(at(`${WORKER}welcome/?a=1`), storage)).toEqual({ to: "go", url: `${EDITOR_URL}welcome/?a=1` });
    saveResume(named("Ada"), storage);
    expect(forwardRoute(at(WORKER), storage)).toEqual({ to: "move" });
    expect(forwardRoute(at(`${WORKER}#r=abc`), storage)).toEqual({ to: "go", url: `${EDITOR_URL}#r=abc` });
    // Any other origin, including a look-alike, is not a forwarder.
    expect(forwardRoute(at("https://shortlist-resume-mcp.shortlist-resume.workers.dev.evil.example/"), storage)).toBeNull();
    expect(oldPath("/welcome/privacy.html", "/")).toBe("welcome/privacy.html");
    expect(oldPath("/", "/")).toBe("");
  });

  it("forwards someone who only opened the old editor, even after the empty resume was saved", () => {
    const storage = memory();
    storage.setItem(MOVED_KEY, "2026-12-16T10:00:00.000Z");
    saveIndex({ active: "main", items: [{ id: "main", name: "" }] }, storage);
    saveResume(emptyResume(), storage);
    storage.setItem(JOBS_KEY, "[]");
    expect(forwardRoute(at(PAGES), storage)).toEqual({ to: "go", url: EDITOR_URL });
  });

  it("sends the same id for the same old copy, so a resume edited at home is not brought back", () => {
    const old = memory();
    saveResume(named("Grace"), old);
    const first = movePayload(old);
    expect(movePayload(old).id).toBe(first.id);
    const home = memory();
    expect(receiveMove(first, home)).toMatchObject({ resumes: 1 });
    expect(receiveMove(movePayload(old), home)).toEqual({ resumes: 0, jobs: 0 });
    expect(loadIndex(home).items).toHaveLength(1);
    saveResume(named("Grace B"), old);
    expect(movePayload(old).id).not.toBe(first.id);
  });

  it("deletes only the old copy of the work, on request", () => {
    const storage = memory();
    const keys = new Map();
    const real = { ...storage, get length() { return keys.size; }, key: (i) => [...keys.keys()][i], setItem: (k, v) => keys.set(k, v), getItem: (k) => keys.get(k) ?? null, removeItem: (k) => keys.delete(k) };
    for (const k of ["resumes:index", "resume:v2", "resume:v2:b2", "jobs:v1", "shortlist:moved", "shortlist:review:b2", "shortlist:theme", "something:else"]) real.setItem(k, "x");
    expect(clearOldCopy(real)).toBe(6);
    expect([...keys.keys()].sort()).toEqual(["shortlist:theme", "something:else"]);
    expect(oldPath("/shortlist-resume/welcome/index.html")).toBe("welcome/");
    expect(oldPath("/shortlist-resume/")).toBe("");
    expect(oldPath("/")).toBe("");
  });

  it("makes one backup file per written resume, for people with too many to carry", () => {
    const pages = memory();
    saveResume(named("Ada"), pages);
    pages.setItem(INDEX_KEY, JSON.stringify({ active: "main", items: [{ id: "main", name: "" }, { id: "b2", name: "Other" }] }));
    saveResume(named("Grace"), pages, keyFor("b2"));
    const files = backupFiles(pages);
    expect(files.map((f) => f.filename)).toEqual(["1-ada.json", "2-other.json"]);
    expect(JSON.parse(files[1].text).resume.info.name).toBe("Grace");
  });

  // GitHub Pages: "Mine" (Ada, open), Grace unnamed, and an empty one; one application.
  function pagesWithResumes() {
    const pages = memory();
    saveResume(named("Ada"), pages);
    pages.setItem(INDEX_KEY, JSON.stringify({ active: "b2", items: [{ id: "main", name: "Mine" }, { id: "b2", name: "" }, { id: "e", name: "" }] }));
    saveResume(named("Grace"), pages, keyFor("b2"));
    saveResume(emptyResume(), pages, keyFor("e"));
    pages.setItem(JOBS_KEY, JSON.stringify([{ id: "j1", company: "Acme", role: "Analyst", status: "applied" }]));
    return pages;
  }

  it("when storage fills up, takes in what fits and adds the rest when offered again", () => {
    const editor = memory();
    const payload = movePayload(pagesWithResumes(), "cm1");
    let room = 1;
    const tight = { ...editor, setItem: (k, v) => { if (k.startsWith("resume:v2:") && room-- <= 0) throw new Error("quota"); editor.setItem(k, v); } };
    const first = receiveMove(payload, tight);
    expect(first).toMatchObject({ resumes: 1, full: true });
    expect(editor.getItem(MOVED_IN_KEY)).toBeNull();
    expect(receiveMove(payload, editor)).toEqual({ resumes: 1, jobs: 0 });
    expect(loadIndex(editor).items.map((i) => loadResume(editor, keyFor(i.id)).info.name).sort()).toEqual(["Ada", "Grace"]);
  });

  it("takes only ids it makes itself, and keeps the list of taken moves short", () => {
    const editor = memory();
    const base = movePayload(pagesWithResumes(), "cx");
    // An id that holds a space could make a real id look taken; a long or odd one grows the key.
    for (const id of ["c1 c2", "x1", "C1", `c${"a".repeat(25)}`, "", "c"]) {
      expect(receiveMove({ ...base, id }, editor), JSON.stringify(id)).toBeNull();
    }
    expect(editor.getItem(MOVED_IN_KEY)).toBeNull();
    for (let i = 0; i < 30; i++) receiveMove({ ...base, id: `c${i}x`, resumes: [] }, editor);
    const kept = editor.getItem(MOVED_IN_KEY).split(" ");
    expect(kept).toHaveLength(20);
    expect(kept.at(-1)).toBe("c29x");
    expect(kept[0]).toBe("c10x");
  });

  it("brings the resumes into a new editor as they were, with no blank one beside them", () => {
    const editor = memory();
    const payload = movePayload(pagesWithResumes(), "cm1");
    expect(receiveMove(payload, editor)).toEqual({ resumes: 2, jobs: 1 });
    const index = loadIndex(editor);
    expect(index.items.map((i) => i.name)).toEqual(["Mine", ""]);
    expect(index.items.map((i) => loadResume(editor, keyFor(i.id)).info.name)).toEqual(["Ada", "Grace"]);
    expect(index.active).toBe(index.items[1].id); // Grace was open
    expect(loadJobs(editor).map((j) => j.company)).toEqual(["Acme"]);
    // The same move again adds nothing.
    expect(receiveMove(payload, editor)).toEqual({ resumes: 0, jobs: 0 });
    expect(loadIndex(editor).items).toHaveLength(2);
    expect(receiveMove({ type: "other" }, editor)).toBeNull();
  });

  it("adds no copy of a resume the editor already has, and keeps the editor's own", () => {
    const editor = memory();
    saveResume(named("Ada"), editor);
    saveResume(named("Linus"), editor, keyFor("x"));
    saveIndex({ active: "main", items: [{ id: "main", name: "" }, { id: "x", name: "Linus" }] }, editor);
    expect(receiveMove(movePayload(pagesWithResumes(), "cm2"), editor)).toEqual({ resumes: 1, jobs: 1 });
    const index = loadIndex(editor);
    expect(index.items.map((i) => loadResume(editor, keyFor(i.id)).info.name)).toEqual(["Ada", "Linus", "Grace"]);
  });

  it("carries the move in the editor's address, in the same tab", async () => {
    const pages = pagesWithResumes();
    const url = await moveUrl(pages, "cm3");
    expect(url.startsWith(`${EDITOR_URL}#move=`)).toBe(true);
    expect(await readMoveHash(new URL(url).hash)).toEqual(movePayload(pages, "cm3"));
    const win = { location: { replace: (to) => (win.went = to) } };
    expect(await moveAway(win, pages)).toBe(true);
    expect(win.went.startsWith(`${EDITOR_URL}#move=`)).toBe(true);
    expect(Date.parse(pages.getItem(MOVED_KEY))).toBeGreaterThan(0);
    expect(loadResume(pages).info.name).toBe("Ada"); // nothing deleted here
  });

  it("stays on GitHub Pages when there is too much to carry", async () => {
    const pages = memory();
    const big = named("Ada");
    big.experience = Array.from({ length: 100 }, () => ({ ...big.experience[0], expdesc: Array.from({ length: 2500 }, () => Math.random().toString(36)).join(" ").slice(0, 20000) }));
    saveResume(big, pages);
    const win = { location: { replace: () => (win.went = true) } };
    expect(await moveAway(win, pages)).toBe(false);
    expect(win.went).toBeUndefined();
    expect(pages.getItem(MOVED_KEY)).toBeNull();
    expect(MAX_MOVE_URL).toBeGreaterThan(100000);
  });

  // The editor's window, opened at href from a page at referrer.
  const editorAt = (href, referrer) => {
    const win = { document: { referrer }, history: { replaceState: (_, __, to) => (win.location = at(new URL(to, href).href)) } };
    win.location = at(href);
    return win;
  };

  it("takes in a move only from GitHub Pages, says so once, and clears the address", async () => {
    const url = await moveUrl(pagesWithResumes(), "cm4");
    const elsewhere = editorAt(url, "https://evil.example/");
    const other = memory();
    await takeMove(elsewhere, other);
    expect(elsewhere.location.href).toBe(EDITOR_URL);
    expect(loadIndex(other).items).toHaveLength(1);
    expect(movedNotice()).toBeNull();

    const editor = memory();
    const win = editorAt(url, `${LANDING_ORIGIN}/`);
    await takeMove(win, editor);
    expect(win.location.href).toBe(EDITOR_URL);
    expect(loadIndex(editor).items.map((i) => loadResume(editor, keyFor(i.id)).info.name)).toEqual(["Ada", "Grace"]);
    expect(movedNotice()).toContain("Your resumes and job applications from the old address are here now.");
    // The next visit: no move in the address, no line.
    await takeMove(editorAt(EDITOR_URL, ""), editor);
    expect(movedNotice()).toBeNull();
  });

  it("takes in a move from either old address, and from no other", async () => {
    const url = await moveUrl(pagesWithResumes(), "cm7");
    for (const home of OLD_HOMES) {
      const editor = memory();
      await takeMove(editorAt(url, `${home.origin}/`), editor);
      expect(loadIndex(editor).items, home.origin).toHaveLength(2);
    }
    const editor = memory();
    await takeMove(editorAt(url, "https://shortlist-resume-mcp.shortlist-resume.workers.dev.evil.example/"), editor);
    expect(loadIndex(editor).items).toHaveLength(1);
  });

  it("brings no doubles for someone who moved once already and still has both old copies", async () => {
    // 0.1.x on GitHub Pages: Ada and Grace. The move to the Worker address
    // carried them (new ids there), and the person then added a third there.
    const github = pagesWithResumes();
    const worker = memory();
    expect(receiveMove(movePayload(github, "cfirst"), worker)).toEqual({ resumes: 2, jobs: 1 });
    saveResume(named("Linus"), worker, keyFor("l1"));
    const wIndex = loadIndex(worker);
    saveIndex({ ...wIndex, items: [...wIndex.items, { id: "l1", name: "" }] }, worker);
    // Now the newest home. Each old address forwards straight to it, in either order.
    const home = memory();
    expect(receiveMove(movePayload(worker), home)).toEqual({ resumes: 3, jobs: 1 });
    expect(receiveMove(movePayload(github), home)).toEqual({ resumes: 0, jobs: 0 });
    expect(loadIndex(home).items.map((i) => loadResume(home, keyFor(i.id)).info.name).sort()).toEqual(["Ada", "Grace", "Linus"]);
    expect(loadJobs(home)).toHaveLength(1);
    const other = memory();
    expect(receiveMove(movePayload(github), other)).toEqual({ resumes: 2, jobs: 1 });
    expect(receiveMove(movePayload(worker), other)).toEqual({ resumes: 1, jobs: 0 });
    expect(loadIndex(other).items).toHaveLength(3);
  });

  it("tidies what the earlier two-tab move left behind, once", async () => {
    const editor = memory();
    saveResume(named("Ada"), editor, keyFor("a1"));
    saveResume(named("Grace"), editor, keyFor("g1"));
    saveIndex({ active: "a1", items: [{ id: "main", name: "" }, { id: "a1", name: "Ada (imported)" }, { id: "g1", name: "Job hunt (imported)" }] }, editor);
    editor.setItem(MOVED_IN_KEY, "old");
    await takeMove(editorAt(EDITOR_URL, ""), editor);
    expect(loadIndex(editor)).toEqual({ active: "a1", items: [{ id: "a1", name: "" }, { id: "g1", name: "Job hunt (imported)" }] });
    // Later, a name the person gives is left alone.
    saveIndex({ active: "a1", items: [{ id: "a1", name: "Ada (imported)" }] }, editor);
    await takeMove(editorAt(EDITOR_URL, ""), editor);
    expect(loadIndex(editor).items[0].name).toBe("Ada (imported)");
  });

  it("asks before adding a move that came with no sign of who sent it", async () => {
    const url = await moveUrl(pagesWithResumes(), "cm5");
    const editor = memory();
    await takeMove(editorAt(url, ""), editor);
    expect(loadIndex(editor).items).toHaveLength(1); // nothing yet
    expect(pendingMove()).toEqual({ resumes: 2 });
    expect(answerMove(true, editor)).toEqual({ resumes: 2, jobs: 1 });
    expect(pendingMove()).toBeNull();
    expect(loadIndex(editor).items.map((i) => loadResume(editor, keyFor(i.id)).info.name)).toEqual(["Ada", "Grace"]);
    // Saying no adds nothing, and the question is gone.
    await takeMove(editorAt(await moveUrl(pagesWithResumes(), "cm6"), ""), memory());
    expect(pendingMove()).toEqual({ resumes: 2 });
    expect(answerMove(false, memory())).toBeNull();
    expect(pendingMove()).toBeNull();
  });

  it("the forwarding page and the editor agree on one address", () => {
    const forward = readFileSync(resolve(__dirname, "../forward/forward.js"), "utf8");
    expect(forward).toContain("../src/site.js");
    for (const page of ["index.html", "404.html", "welcome/index.html", "welcome/privacy.html"]) {
      const html = readFileSync(resolve(__dirname, "../forward", page), "utf8");
      expect(html).toContain("forward.js");
      expect(html).toContain("noscript");
    }
    expect(EDITOR_URL.startsWith("https://")).toBe(true);
  });
});
