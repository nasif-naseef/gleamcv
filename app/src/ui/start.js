import { INDEX_KEY } from "../resume/library";
import { STORAGE_KEY, migrateLegacyStorage } from "../resume/model";
import { awayFromSite } from "../site";
import { readShareHash } from "../resume/shareHash";
import { pendingMove } from "../moveState";

// Where a visit begins.
//
//   a share link, the CLI hand-off, the move from GitHub Pages, a live session
//   in this tab         -> the editor, writing (they keep working exactly as before)
//   anything saved      -> the editor, writing
//   nothing saved, the root, first visit
//                       -> the landing page (/welcome/)
//   "?connect"          -> the editor, on Connect AI (the landing page's guide links to it)
//   "?start"            -> the Start screen ("What is this resume for?")
//
// This computer's copy (the CLI's `open`, `npm run dev`) has no landing page
// to send anyone to, so there the Start screen opens instead.
export const LANDING = "welcome/";

const quiet = (fn, fallback = null) => {
  try {
    return fn();
  } catch {
    return fallback;
  }
};

// Saved work: a list of resumes, a resume, or the oldest format (one key per
// field), which the editor still reads and moves over.
export const hasSavedWork = (storage) =>
  quiet(() => storage.getItem(INDEX_KEY) !== null || storage.getItem(STORAGE_KEY) !== null || migrateLegacyStorage(storage) !== null, false);

const hasLiveSession = (session) =>
  quiet(() => {
    for (let i = 0; i < session.length; i++) if (session.key(i)?.startsWith("shortlist:live:")) return true;
    return false;
  }, false);

// Returns { to: "write" | "connect" | "start" | "landing", url? }.
export function startRoute({ location = window.location, storage = window.localStorage, session = window.sessionStorage, handoff = window.__SHORTLIST_IMPORT__ } = {}) {
  if (handoff || readShareHash(location.hash) !== null || /^#move=/.test(location.hash) || pendingMove()) return { to: "write" };
  if (new URLSearchParams(location.search).has("connect")) return { to: "connect" };
  if (hasLiveSession(session)) return { to: "write" };
  if (hasSavedWork(storage)) return { to: "write" };
  if (new URLSearchParams(location.search).has("start") || awayFromSite(location)) return { to: "start" };
  return { to: "landing", url: new URL(LANDING, location.href).href };
}
