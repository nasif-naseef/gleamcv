import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import React from "react";
import { EDITOR_URL, LANDING_ORIGIN } from "./site";
import { EDITOR_ORIGIN, MOVED_KEY, landingRoute, listenForMove, movePayload, receiveMove, startMove } from "./move";
import { INDEX_KEY, keyFor, loadIndex } from "./resume/library";
import { STORAGE_KEY, emptyResume, loadResume, saveResume } from "./resume/model";
import { JOBS_KEY, loadJobs } from "./resume/jobs";
import MoveBanner from "./component/MoveBanner";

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
  it("sends share links and new visitors on, and keeps people with resumes here", () => {
    const storage = memory();
    expect(landingRoute(at(`${EDITOR_URL}#r=abc`), storage)).toBeNull();
    expect(landingRoute(at("http://localhost:4173/"), storage)).toBeNull();
    expect(landingRoute(at(`${PAGES}#r=abc`), storage)).toBe(`${EDITOR_URL}#r=abc`);
    expect(landingRoute(at(PAGES), storage)).toBe(`${PAGES}welcome/`);
    saveResume(named("Ada"), storage);
    expect(landingRoute(at(PAGES), storage)).toBeNull();
    storage.setItem(MOVED_KEY, "2026-12-16");
    expect(landingRoute(at(PAGES), storage)).toBe(EDITOR_URL);
  });

  it("moves every resume and the applications as new ones, once, skipping empty ones", () => {
    const pages = memory();
    saveResume(named("Ada"), pages);
    pages.setItem(INDEX_KEY, JSON.stringify({ active: "main", items: [{ id: "main", name: "Mine" }, { id: "b2", name: "" }, { id: "e", name: "" }] }));
    saveResume(named("Grace"), pages, keyFor("b2"));
    saveResume(emptyResume(), pages, keyFor("e"));
    pages.setItem(JOBS_KEY, JSON.stringify([{ id: "j1", company: "Acme", role: "Analyst", status: "applied" }]));

    const editor = memory();
    saveResume(named("Already here"), editor);
    const payload = movePayload(pages, "m1");
    expect(receiveMove(payload, editor)).toEqual({ resumes: 2, jobs: 1 });
    const index = loadIndex(editor);
    expect(index.items.map((i) => i.name)).toEqual(["", "Mine", "Grace (imported)"]);
    expect(loadResume(editor, keyFor(index.items[1].id)).info.name).toBe("Ada");
    expect(loadResume(editor).info.name).toBe("Already here");
    expect(loadJobs(editor).map((j) => j.company)).toEqual(["Acme"]);
    expect(receiveMove(payload, editor)).toEqual({ resumes: 0, jobs: 0 });
    expect(loadIndex(editor).items).toHaveLength(3);
    expect(receiveMove({ type: "other" }, editor)).toBeNull();
  });

  it("hands the resumes over between the two tabs, and only between them", async () => {
    const pages = memory();
    saveResume(named("Ada"), pages);
    const editorStorage = memory();
    const listeners = { pages: [], editor: [] };
    const sent = [];
    let reloaded = false;
    const pagesWin = {
      addEventListener: (_, f) => listeners.pages.push(f),
      removeEventListener: (_, f) => (listeners.pages = listeners.pages.filter((g) => g !== f)),
      postMessage: (data, origin) => {
        sent.push(["to pages", data.type, origin]);
        listeners.pages.forEach((f) => f({ data, origin: EDITOR_ORIGIN, source: editorWin }));
      },
      open: (url) => {
        editorWin.location = { ...at(url), reload: () => (reloaded = true) };
        queueMicrotask(() => listenForMove(editorWin, editorStorage));
        return editorWin;
      },
    };
    const editorWin = {
      opener: pagesWin,
      history: { replaceState: () => {} },
      addEventListener: (_, f) => listeners.editor.push(f),
      removeEventListener: (_, f) => (listeners.editor = listeners.editor.filter((g) => g !== f)),
      postMessage: (data, origin) => {
        sent.push(["to editor", data.type, origin]);
        // Another page posting first is ignored.
        listeners.editor.forEach((f) => f({ data, origin: "https://evil.example", source: pagesWin }));
        listeners.editor.forEach((f) => f({ data, origin: LANDING_ORIGIN, source: pagesWin }));
      },
    };
    const moved = await startMove(pagesWin, pages, { timeout: 1000 });
    expect(moved).toEqual({ resumes: 1, jobs: 0 });
    expect(sent).toEqual([
      ["to pages", "shortlist:ready", LANDING_ORIGIN],
      ["to editor", "shortlist:move", EDITOR_ORIGIN],
      ["to pages", "shortlist:moved", LANDING_ORIGIN],
    ]);
    expect(loadIndex(editorStorage).items).toHaveLength(2);
    expect(reloaded).toBe(true);
    expect(pages.getItem(MOVED_KEY)).not.toBeNull();
    expect(loadResume(pages).info.name).toBe("Ada");
  });

  it("says so when the browser blocks the new tab", async () => {
    await expect(startMove({ open: () => null }, memory())).rejects.toThrow(/blocked the new tab/);
  });

  it("offers the move only on GitHub Pages", () => {
    const { unmount } = render(<MoveBanner location={at("http://localhost/")} />);
    expect(screen.queryByText(/new address/)).toBeNull();
    unmount();
    render(<MoveBanner location={at(PAGES)} />);
    expect(screen.getByRole("heading", { name: "Shortlist's editor has a new address" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Move my resumes" })).toBeTruthy();
  });

  it("the landing page sends its editor links to the same address, with the same test", () => {
    const html = readFileSync(resolve(__dirname, "../welcome/index.html"), "utf8");
    expect(html).toContain(`a.href = "${EDITOR_URL}"`);
    expect(html).toContain(`location.origin !== "${LANDING_ORIGIN}"`);
    for (const key of [MOVED_KEY, INDEX_KEY, STORAGE_KEY]) expect(html).toContain(`"${key}"`);
  });
});
