import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import React from "react";
import { EDITOR_URL, LANDING_ORIGIN } from "./site";
import { MAX_MOVE_URL, MOVED_IN_KEY, MOVED_KEY, landingRoute, moveAway, movePayload, moveUrl, readMoveHash, receiveMove, takeMove } from "./move";
import { INDEX_KEY, keyFor, loadIndex, saveIndex } from "./resume/library";
import { STORAGE_KEY, emptyResume, loadResume, saveResume } from "./resume/model";
import { JOBS_KEY, loadJobs } from "./resume/jobs";
import MovedNotice from "./component/MovedNotice";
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

beforeEach(() => localStorage.clear());

describe("GitHub Pages is the landing page, the editor is on Cloudflare", () => {
  it("sends share links and new visitors on, and moves people with resumes here", () => {
    const storage = memory();
    expect(landingRoute(at(`${EDITOR_URL}#r=abc`), storage)).toBeNull();
    expect(landingRoute(at("http://localhost:4173/"), storage)).toBeNull();
    expect(landingRoute(at(`${PAGES}#r=abc`), storage)).toBe(`${EDITOR_URL}#r=abc`);
    expect(landingRoute(at(PAGES), storage)).toBe(`${PAGES}welcome/`);
    saveResume(named("Ada"), storage);
    expect(landingRoute(at(PAGES), storage)).toBe("move");
    expect(landingRoute(at(`${PAGES}#r=abc`), storage)).toBe(`${EDITOR_URL}#r=abc`);
    storage.setItem(MOVED_KEY, "1");
    expect(landingRoute(at(PAGES), storage)).toBe(EDITOR_URL);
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

  it("brings the resumes into a new editor as they were, with no blank one beside them", () => {
    const editor = memory();
    const payload = movePayload(pagesWithResumes(), "m1");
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
    expect(receiveMove(movePayload(pagesWithResumes(), "m2"), editor)).toEqual({ resumes: 1, jobs: 1 });
    const index = loadIndex(editor);
    expect(index.items.map((i) => loadResume(editor, keyFor(i.id)).info.name)).toEqual(["Ada", "Linus", "Grace"]);
  });

  it("carries the move in the editor's address, in the same tab", async () => {
    const pages = pagesWithResumes();
    const url = await moveUrl(pages, "m3");
    expect(url.startsWith(`${EDITOR_URL}#move=`)).toBe(true);
    expect(await readMoveHash(new URL(url).hash)).toEqual(movePayload(pages, "m3"));
    const win = { location: { replace: (to) => (win.went = to) } };
    expect(await moveAway(win, pages)).toBe(true);
    expect(win.went.startsWith(`${EDITOR_URL}#move=`)).toBe(true);
    expect(pages.getItem(MOVED_KEY)).toBe("1");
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
    const url = await moveUrl(pagesWithResumes(), "m4");
    const elsewhere = editorAt(url, "https://evil.example/");
    const other = memory();
    await takeMove(elsewhere, other);
    expect(elsewhere.location.href).toBe(EDITOR_URL);
    expect(loadIndex(other).items).toHaveLength(1);
    render(<MovedNotice />);
    expect(screen.queryByRole("status")).toBeNull();

    const editor = memory();
    const win = editorAt(url, `${LANDING_ORIGIN}/`);
    await takeMove(win, editor);
    expect(win.location.href).toBe(EDITOR_URL);
    expect(loadIndex(editor).items.map((i) => loadResume(editor, keyFor(i.id)).info.name)).toEqual(["Ada", "Grace"]);
    const { unmount } = render(<MovedNotice />);
    expect(screen.getByRole("status").textContent).toContain("Your resumes and job applications from Shortlist's old address are here now.");
    unmount();
    // The next visit: no move in the address, no line.
    await takeMove(editorAt(EDITOR_URL, ""), editor);
    render(<MovedNotice />);
    expect(screen.queryByRole("status")).toBeNull();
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

  it("the landing page script sends its editor links to the same address, with the same test", () => {
    const html = readFileSync(resolve(__dirname, "../welcome/page.js"), "utf8");
    expect(html).toContain(`a.href = "${EDITOR_URL}?start"`); // the editor opens on its Start screen (ui/start.js)
    expect(html).toContain(`location.origin !== "${LANDING_ORIGIN}"`);
    for (const key of [MOVED_KEY, INDEX_KEY, STORAGE_KEY]) expect(html).toContain(`"${key}"`);
  });
});
