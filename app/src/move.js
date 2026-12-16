// GitHub Pages is the landing page; the editor runs on the Cloudflare address
// (EDITOR_URL), beside the MCP server and live sessions. Resumes are kept in
// each address's own browser storage, so the first time someone with resumes
// opens the editor on GitHub Pages, it carries them over by itself:
//
// GitHub Pages packs its resumes and job applications into the fragment of
// EDITOR_URL#move=... (deflated, base64url; a fragment never reaches a
// server), marks itself as moved and goes there in the same tab. The editor
// accepts the fragment only when the page that sent it is GitHub Pages
// (document.referrer), adds what it doesn't already have under the same names,
// drops the fragment from the address and shows one line saying the resumes
// are here. Later visits to GitHub Pages go straight to the editor.
import { EDITOR_URL, LANDING_ORIGIN } from "./site";
import { INDEX_KEY, MAIN_ID, deleteResume, keyFor, loadIndex, parseBackup, saveIndex } from "./resume/library";
import { STORAGE_KEY, isResumeEmpty, loadResume, normalizeResume, saveResume } from "./resume/model";
import { loadJobs, mergeJobs, normalizeJobs, saveJobs } from "./resume/jobs";
import { collect, fromBase64Url, through, toBase64Url } from "./resume/share";

export const EDITOR_ORIGIN = new URL(EDITOR_URL).origin;
// On GitHub Pages: set once the resumes have gone, so visits go to EDITOR_URL.
export const MOVED_KEY = "shortlist:moved";
// On the editor: the moves already taken in, so a repeated one adds nothing.
export const MOVED_IN_KEY = "shortlist:moved-in";
// On the editor: set once the leftovers of the first, two-tab move are tidied.
export const TIDIED_KEY = "shortlist:moved-tidied";
const MOVE_PREFIX = "#move=";
const MAX_MOVE_JSON = 20_000_000;
// Browsers keep addresses of a few megabytes; past this, the editor stays here.
export const MAX_MOVE_URL = 1_500_000;

// welcome/index.html repeats this test in a few lines of its own: keep them the same.
export const hasResumesHere = (storage) =>
  !storage.getItem(MOVED_KEY) && (storage.getItem(INDEX_KEY) !== null || storage.getItem(STORAGE_KEY) !== null);

const isShareHash = (hash) => /^#r=/.test(hash || "");

// Where a visit to the editor on GitHub Pages goes: a share link opens on the
// editor's address; with resumes here, "move" (see moveUrl); after a move, the
// editor's address; with nothing here, the landing page. Elsewhere, null: stay.
export function landingRoute(location, storage) {
  if (location.origin !== LANDING_ORIGIN) return null;
  if (isShareHash(location.hash)) return EDITOR_URL + location.hash;
  if (storage.getItem(MOVED_KEY)) return EDITOR_URL;
  if (hasResumesHere(storage)) return "move";
  return new URL("welcome/", location.href).href;
}

// ---- packing (the same encoding as share links, see resume/share.js) ----

// Everything worth moving from this browser: each resume with its name, which
// one was open, and the job applications. Empty resumes stay behind.
export function movePayload(storage, id = Math.random().toString(36).slice(2)) {
  const index = loadIndex(storage);
  const resumes = index.items
    .map((item) => ({ name: item.name, active: item.id === index.active, resume: loadResume(storage, keyFor(item.id)) }))
    .filter((r) => !isResumeEmpty(r.resume));
  return { id, resumes, jobs: loadJobs(storage) };
}

// The editor's address carrying this browser's resumes, or null when there is
// too much to carry in an address.
export async function moveUrl(storage, id) {
  const json = new TextEncoder().encode(JSON.stringify(movePayload(storage, id)));
  const url = EDITOR_URL + MOVE_PREFIX + toBase64Url(await collect(through(json, new CompressionStream("deflate-raw")), Infinity));
  return url.length <= MAX_MOVE_URL ? url : null;
}

// On GitHub Pages with resumes here: go to the editor with them, in this tab.
// Returns false (stay here) when they can't be carried.
export async function moveAway(win = window, storage = win.localStorage) {
  const url = await moveUrl(storage);
  if (!url) return false;
  storage.setItem(MOVED_KEY, "1");
  win.location.replace(url);
  return true;
}

export async function readMoveHash(hash) {
  if (!hash?.startsWith(MOVE_PREFIX)) return null;
  const inflated = await collect(through(fromBase64Url(hash.slice(MOVE_PREFIX.length)), new DecompressionStream("deflate-raw")), MAX_MOVE_JSON);
  return JSON.parse(new TextDecoder().decode(inflated));
}

// ---- taking it in ----

const same = (a, b) => JSON.stringify(normalizeResume(a)) === JSON.stringify(normalizeResume(b));

// Adds the moved resumes the editor doesn't already have, under their own
// names, and opens the one that was open. A blank resume the editor started
// with goes. Returns how many resumes and applications were added, or null for
// something that isn't a move.
export function receiveMove(payload, storage) {
  if (!payload || typeof payload.id !== "string" || !Array.isArray(payload.resumes)) return null;
  if ((storage.getItem(MOVED_IN_KEY) || "").split(" ").includes(payload.id)) return { resumes: 0, jobs: 0 };
  let index = loadIndex(storage);
  const have = index.items.map((i) => ({ id: i.id, resume: loadResume(storage, keyFor(i.id)) }));
  let resumes = 0;
  let open = null;
  for (const item of payload.resumes) {
    let resume;
    try {
      ({ resume } = parseBackup(JSON.stringify(item?.resume ?? null)));
    } catch {
      continue; // empty or unreadable
    }
    const existing = have.find((h) => same(h.resume, resume));
    if (existing) {
      if (item.active) open = existing.id;
      continue;
    }
    const id = Math.random().toString(36).slice(2, 10);
    if (!saveResume(resume, storage, keyFor(id))) break;
    index = { ...index, items: [...index.items, { id, name: typeof item.name === "string" ? item.name : "" }] };
    have.push({ id, resume });
    resumes += 1;
    if (item.active || !open) open = id;
  }
  if (open) index = { ...index, active: open };
  index = dropBlankMain(index, storage);
  saveIndex(index, storage);
  const { jobs, added } = mergeJobs(loadJobs(storage), normalizeJobs(payload.jobs));
  if (added) saveJobs(jobs, storage);
  storage.setItem(MOVED_IN_KEY, [storage.getItem(MOVED_IN_KEY), payload.id].filter(Boolean).join(" "));
  return { resumes, jobs: added };
}

// The editor's own first resume, if nobody has written in it and there are others.
function dropBlankMain(index, storage) {
  const main = index.items.find((i) => i.id === MAIN_ID);
  if (!main || main.name || index.items.length < 2 || !isResumeEmpty(loadResume(storage, STORAGE_KEY))) return index;
  return deleteResume(index, MAIN_ID, storage);
}

// Run on the editor before the app renders. Takes in a move that GitHub Pages
// sent, and once tidies what the earlier two-tab move left: a blank first
// resume beside the moved ones, and " (imported)" after their names.
export async function takeMove(win = window, storage = win.localStorage) {
  notice = null;
  if (win.location.origin !== EDITOR_ORIGIN) return;
  if (win.location.hash.startsWith(MOVE_PREFIX)) {
    const hash = win.location.hash;
    win.history.replaceState(null, "", win.location.pathname + win.location.search);
    let from = "";
    try {
      from = new URL(win.document.referrer).origin;
    } catch {
      // No referrer: not from GitHub Pages.
    }
    if (from === LANDING_ORIGIN) {
      try {
        const moved = receiveMove(await readMoveHash(hash), storage);
        if (moved && (moved.resumes || moved.jobs)) notice = moved;
      } catch {
        // A damaged move: the resumes are still on GitHub Pages.
      }
    }
  }
  if (storage.getItem(MOVED_IN_KEY) && !storage.getItem(TIDIED_KEY)) {
    let index = loadIndex(storage);
    index = {
      ...index,
      items: index.items.map((i) => {
        const person = loadResume(storage, keyFor(i.id)).info.name.trim();
        return person && i.name === `${person} (imported)` ? { ...i, name: "" } : i;
      }),
    };
    saveIndex(dropBlankMain(index, storage), storage);
    storage.setItem(TIDIED_KEY, "1");
  }
}

// What the editor says after taking in a move, on that one visit: the address
// no longer carries the move, so a reload shows nothing.
let notice = null;
export function movedNotice() {
  if (!notice) return null;
  const { resumes, jobs } = notice;
  const things = [resumes && (resumes === 1 ? "Your resume" : "Your resumes"), jobs && (resumes ? "job applications" : "Your job applications")].filter(Boolean);
  return `${things.join(" and ")} from Shortlist's old address ${resumes === 1 && !jobs ? "is" : "are"} here now.`;
}
