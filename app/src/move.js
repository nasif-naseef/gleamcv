// GitHub Pages is the landing page; the editor runs on the Cloudflare address
// (EDITOR_URL), beside the MCP server and live sessions. Resumes are kept in
// each address's own browser storage, so a person who already has resumes on
// GitHub Pages keeps the editor there, with an offer to move them over once.
//
// The move: the GitHub Pages editor opens EDITOR_URL#move in a new tab, that
// tab says "ready" to its opener, the opener sends its resumes and job
// applications, and the new tab imports them as new resumes and reloads.
// Each side only listens to the other's exact origin and window.
import { EDITOR_URL, LANDING_ORIGIN } from "./site";
import { INDEX_KEY, backupFile, importResume, loadIndex, parseBackup, saveIndex } from "./resume/library";
import { STORAGE_KEY } from "./resume/model";
import { JOBS_KEY, loadJobs, mergeJobs, normalizeJobs, saveJobs } from "./resume/jobs";

export const EDITOR_ORIGIN = new URL(EDITOR_URL).origin;
// On GitHub Pages: set once the resumes have moved, so visits go to EDITOR_URL.
export const MOVED_KEY = "shortlist:moved";
// On the editor: the last move imported, so a second "move" message adds nothing.
export const MOVED_IN_KEY = "shortlist:moved-in";
export const MOVE_HASH = "#move";

// welcome/index.html repeats this test in a few lines of its own: keep them the same.
export const hasResumesHere = (storage) =>
  !storage.getItem(MOVED_KEY) && (storage.getItem(INDEX_KEY) !== null || storage.getItem(STORAGE_KEY) !== null);

const isShareHash = (hash) => /^#r=/.test(hash || "");

// Where a visit to the editor on GitHub Pages should go, or null to stay:
// a share link opens on the editor's address; with no resumes here, the
// landing page; after a move, the editor's address.
export function landingRoute(location, storage) {
  if (location.origin !== LANDING_ORIGIN) return null;
  if (isShareHash(location.hash)) return EDITOR_URL + location.hash;
  if (storage.getItem(MOVED_KEY)) return EDITOR_URL;
  if (!hasResumesHere(storage)) return new URL("welcome/", location.href).href;
  return null;
}

// What the GitHub Pages side sends: each resume as its backup file's text,
// and the job applications.
export function movePayload(storage, id = Math.random().toString(36).slice(2)) {
  const index = loadIndex(storage);
  return {
    type: "shortlist:move",
    id,
    resumes: index.items.map((item) => backupFile(item.id, item.name, storage).text),
    jobs: loadJobs(storage),
  };
}

// The editor side: imports a payload as new resumes. Empty or unreadable ones
// are skipped. Returns the number of resumes and applications added.
export function receiveMove(payload, storage) {
  if (!payload || payload.type !== "shortlist:move" || typeof payload.id !== "string" || !Array.isArray(payload.resumes)) {
    return null;
  }
  if (storage.getItem(MOVED_IN_KEY) === payload.id) return { resumes: 0, jobs: 0 };
  let index = loadIndex(storage);
  let resumes = 0;
  for (const text of payload.resumes) {
    if (typeof text !== "string") continue;
    try {
      index = importResume(index, parseBackup(text), storage);
      resumes += 1;
    } catch {
      // An empty resume, or one that doesn't fit: skip it.
    }
  }
  saveIndex(index, storage);
  const { jobs, added } = mergeJobs(loadJobs(storage), normalizeJobs(payload.jobs));
  if (added) saveJobs(jobs, storage);
  storage.setItem(MOVED_IN_KEY, payload.id);
  return { resumes, jobs: added };
}

// The editor side, run before the app renders: opened with #move by the
// GitHub Pages editor, it asks for the resumes and reloads once they're in.
export function listenForMove(win = window, storage = win.localStorage) {
  if (win.location.hash !== MOVE_HASH || win.location.origin !== EDITOR_ORIGIN || !win.opener) return;
  const opener = win.opener;
  win.history.replaceState(null, "", win.location.pathname + win.location.search);
  const onMessage = (event) => {
    if (event.origin !== LANDING_ORIGIN || event.source !== opener) return;
    const result = receiveMove(event.data, storage);
    if (!result) return;
    win.removeEventListener("message", onMessage);
    opener.postMessage({ type: "shortlist:moved", id: event.data.id, ...result }, LANDING_ORIGIN);
    win.location.reload();
  };
  win.addEventListener("message", onMessage);
  opener.postMessage({ type: "shortlist:ready" }, LANDING_ORIGIN);
}

// The GitHub Pages side: opens the editor and sends it everything once it is
// ready. Resolves with the counts moved; the resumes here are left as they are.
export function startMove(win = window, storage = win.localStorage, { timeout = 60000 } = {}) {
  const payload = movePayload(storage);
  const target = win.open(EDITOR_URL + MOVE_HASH, "_blank");
  if (!target) return Promise.reject(new Error("Your browser blocked the new tab. Allow pop-ups for this page and try again."));
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      win.removeEventListener("message", onMessage);
      reject(new Error("The new address didn't answer. Check that it opened, then try again."));
    }, timeout);
    function onMessage(event) {
      if (event.origin !== EDITOR_ORIGIN || event.source !== target) return;
      if (event.data?.type === "shortlist:ready") target.postMessage(payload, EDITOR_ORIGIN);
      if (event.data?.type === "shortlist:moved" && event.data.id === payload.id) {
        clearTimeout(timer);
        win.removeEventListener("message", onMessage);
        storage.setItem(MOVED_KEY, new Date().toISOString());
        resolve({ resumes: event.data.resumes, jobs: event.data.jobs });
      }
    }
    win.addEventListener("message", onMessage);
  });
}
