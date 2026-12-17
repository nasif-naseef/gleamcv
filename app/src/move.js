// The Cloudflare Pages address (EDITOR_URL) is GleamCV's one home: the landing
// page, the editor, the MCP server and live sessions. The two addresses it had
// before (OLD_HOMES in site.js: GitHub Pages and the Worker's own address) only
// forward to it. Resumes are kept in each address's own browser storage, so a
// person who saved resumes at an old address has them carried over:
//
// The forwarding page at an old address packs the resumes and job applications
// into the fragment of EDITOR_URL#move=... (deflated, base64url; a fragment
// never reaches a server), stamps itself as "sent" and goes there in the same
// tab. The editor accepts the fragment when the page that sent it is one of the
// old addresses (document.referrer), adds what it doesn't already have under
// the same names, drops the fragment from the address and shows one line saying
// the resumes are here. With no referrer (a browser setting or an extension
// strips it) it cannot tell who sent the fragment, so it asks first.
//
// Someone who already moved once (GitHub Pages to the Worker address) has the
// same resumes at both old addresses. Each forwards straight to the home
// address, never through the other, and the editor adds a resume only if it
// does not already have one with the same content, so nothing arrives twice.
//
// Nothing here decides the move is done: the resumes stay at the old address
// until the person deletes that copy, and the forwarding page offers them
// again every time (adding is safe: what is already there is skipped). That
// is how a move that failed on the way (the editor was down, storage was full,
// the referrer was empty) is never lost.
import { EDITOR_URL, OLD_HOMES } from "./site";
import { INDEX_KEY, MAIN_ID, backupFile, deleteResume, keyFor, loadIndex, parseBackup, saveIndex } from "./resume/library";
import { STORAGE_KEY, isResumeEmpty, loadResume, normalizeResume, saveResume } from "./resume/model";
import { JOBS_KEY, loadJobs, mergeJobs, normalizeJobs, saveJobs } from "./resume/jobs";
import { collect, fromBase64Url, through, toBase64Url } from "./resume/share";

export const EDITOR_ORIGIN = new URL(EDITOR_URL).origin;
// On GitHub Pages: the time the resumes were last sent. A stamp, not a decision: see above.
export const MOVED_KEY = "shortlist:moved";
// On the editor: the moves already taken in, so a repeated one adds nothing.
export const MOVED_IN_KEY = "shortlist:moved-in";
// A move's id as contentId makes it ("c" and base 36 digits), and how many taken moves are remembered.
const MOVE_ID = /^c[a-z0-9]{1,24}$/;
const MOVED_IN_KEPT = 20;
// On the editor: set once the leftovers of the first, two-tab move are tidied.
export const TIDIED_KEY = "shortlist:moved-tidied";
const MOVE_PREFIX = "#move=";
const MAX_MOVE_JSON = 20_000_000;
// Browsers keep addresses of a few megabytes; past this, the editor stays here.
export const MAX_MOVE_URL = 1_500_000;

// Anything worth carrying in this browser: a resume with something written in
// it, or a job application. The empty resume the editor creates on a first
// visit does not count, so someone who only looked is forwarded without a stop.
export function hasResumesHere(storage) {
  const index = loadIndex(storage);
  return index.items.some((item) => !isResumeEmpty(loadResume(storage, keyFor(item.id)))) || loadJobs(storage).length > 0;
}

const isShareHash = (hash) => /^#r=/.test(hash || "");

// The path of an old GitHub Pages address after the project folder: "" for the
// root, "welcome/" and "welcome/privacy.html" for the pages. The forwarding
// pages sit at the same paths (and 404.html answers every other one).
export function oldPath(pathname, base = OLD_HOMES[0].path) {
  if (!pathname.startsWith(base)) return "";
  return pathname.slice(base.length).replace(/^index\.html$/, "").replace(/(^|\/)index\.html$/, "$1");
}

// The old home a page is on, or undefined (the home address, a local copy).
export const oldHome = (origin) => OLD_HOMES.find((home) => home.origin === origin);

// What the forwarding page on GitHub Pages does with this visit:
//   { to: "go", url }     straight to the same page on the home address (a share
//                         link keeps its #r=; nothing saved here)
//   { to: "move" }        resumes here, never sent: carry them over (moveAway)
//   { to: "ask" }         resumes here that were sent before: show the choices
//                         (open again, save a file, delete the old copy)
// Anywhere else (the home address itself, a local copy) null: this is not a forwarder.
export function forwardRoute(location, storage) {
  const home = oldHome(location.origin);
  if (!home) return null;
  const rest = oldPath(location.pathname, home.path);
  if (isShareHash(location.hash)) return { to: "go", url: EDITOR_URL + location.hash };
  if (!hasResumesHere(storage)) return { to: "go", url: EDITOR_URL + rest + (location.search || "") };
  return { to: storage.getItem(MOVED_KEY) ? "ask" : "move" };
}

// ---- packing (the same encoding as share links, see resume/share.js) ----

// Everything worth moving from this browser: each resume with its name, which
// one was open, and the job applications. Empty resumes stay behind.
// The id names this content, not this visit: pressing "open again" with the
// same old copy sends the same id, which the editor already took in, so a resume
// edited at home is not brought back a second time. Changed old content, a new id.
export function movePayload(storage, id) {
  const index = loadIndex(storage);
  const resumes = index.items
    .map((item) => ({ name: item.name, active: item.id === index.active, resume: loadResume(storage, keyFor(item.id)) }))
    .filter((r) => !isResumeEmpty(r.resume));
  const jobs = loadJobs(storage);
  return { id: id ?? contentId(JSON.stringify({ resumes, jobs })), resumes, jobs };
}

// A short fingerprint (two 32-bit FNV-1a hashes), enough to tell one old copy from another.
function contentId(text) {
  let a = 0x811c9dc5;
  let b = 0x01000193;
  for (let i = 0; i < text.length; i++) {
    a = Math.imul(a ^ text.charCodeAt(i), 16777619) >>> 0;
    b = Math.imul(b + text.charCodeAt(i), 2246822519) >>> 0;
  }
  return `c${a.toString(36)}${b.toString(36)}`;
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
  storage.setItem(MOVED_KEY, new Date().toISOString());
  win.location.replace(url);
  return true;
}

// Every key that holds a person's work here: the list, each resume, the
// applications, each change review and the "sent" stamp. Not the theme.
export const isOldCopyKey = (key) =>
  key === INDEX_KEY || key === STORAGE_KEY || key === MOVED_KEY || key === JOBS_KEY || key.startsWith(`${STORAGE_KEY}:`) || key.startsWith("shortlist:review:");

// "Delete the old copy" on GitHub Pages. Returns how many keys it removed.
export function clearOldCopy(storage) {
  const keys = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key && isOldCopyKey(key)) keys.push(key);
  }
  keys.forEach((key) => storage.removeItem(key));
  return keys.length;
}

// One backup file per resume, for the person whose resumes are too many to carry in an address.
export function backupFiles(storage) {
  const index = loadIndex(storage);
  return index.items
    .map((item) => ({ item, resume: loadResume(storage, keyFor(item.id)) }))
    .filter(({ resume }) => !isResumeEmpty(resume))
    .map(({ item, resume }, i) => {
      const file = backupFile(item.id, item.name, storage, resume);
      return { ...file, filename: `${i + 1}-${file.filename}` };
    });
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
  // The id is one this file makes (contentId), nothing else: a space in it, or a long one, could make
  // a later real move look taken, or grow the list without end.
  if (!payload || typeof payload.id !== "string" || !MOVE_ID.test(payload.id) || !Array.isArray(payload.resumes)) return null;
  if ((storage.getItem(MOVED_IN_KEY) || "").split(" ").includes(payload.id)) return { resumes: 0, jobs: 0 };
  let index = loadIndex(storage);
  const have = index.items.map((i) => ({ id: i.id, resume: loadResume(storage, keyFor(i.id)) }));
  let resumes = 0;
  let open = null;
  let full = false;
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
    if (!saveResume(resume, storage, keyFor(id))) {
      full = true;
      break;
    }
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
  // Storage filled up: the move is not recorded as taken in, so offering it
  // again adds the rest (resumes already here are skipped by content).
  if (full) return { resumes, jobs: added, full: true };
  storage.setItem(MOVED_IN_KEY, [...(storage.getItem(MOVED_IN_KEY) || "").split(" "), payload.id].filter(Boolean).slice(-MOVED_IN_KEPT).join(" "));
  return { resumes, jobs: added };
}

// The editor's own first resume, if nobody has written in it and there are others.
function dropBlankMain(index, storage) {
  const main = index.items.find((i) => i.id === MAIN_ID);
  if (!main || main.name || index.items.length < 2 || !isResumeEmpty(loadResume(storage, STORAGE_KEY))) return index;
  return deleteResume(index, MAIN_ID, storage);
}

// A move that arrived with no sign of who sent it: kept in memory, shown as a
// question (ui/Banners.jsx), and added only if the person says yes.
let pending = null;
export const pendingMove = () => (pending ? { resumes: pending.payload.resumes.length } : null);
export function answerMove(accept, storage = window.localStorage) {
  const waiting = pending;
  pending = null;
  if (!accept || !waiting) return null;
  const moved = receiveMove(waiting.payload, storage);
  if (moved && (moved.resumes || moved.jobs || moved.full)) notice = moved;
  return moved;
}

// Run on the editor before the app renders. Takes in a move that GitHub Pages
// sent, and once tidies what the earlier two-tab move left: a blank first
// resume beside the moved ones, and " (imported)" after their names.
export async function takeMove(win = window, storage = win.localStorage) {
  notice = null;
  pending = null;
  if (win.location.origin !== EDITOR_ORIGIN) return;
  if (win.location.hash.startsWith(MOVE_PREFIX)) {
    const hash = win.location.hash;
    win.history.replaceState(null, "", win.location.pathname + win.location.search);
    let from = "";
    try {
      from = new URL(win.document.referrer).origin;
    } catch {
      // No referrer: it may be GitHub Pages with the referrer stripped.
    }
    try {
      const payload = await readMoveHash(hash);
      if (oldHome(from)) {
        const moved = receiveMove(payload, storage);
        if (moved && (moved.resumes || moved.jobs || moved.full)) notice = moved;
      } else if (!from && payload && Array.isArray(payload.resumes) && payload.resumes.length) {
        pending = { payload };
      }
    } catch {
      // A damaged move: the resumes are still on GitHub Pages.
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
  const { resumes, jobs, full } = notice;
  if (full) return `${resumes ? `${resumes} of your resumes came from the old address, but the rest did not fit:` : "Your resumes from the old address did not come across:"} this browser has no more room. Free some space, then open GleamCV from the old address again to add the rest. Nothing was removed there.`;
  const things = [resumes && (resumes === 1 ? "Your resume" : "Your resumes"), jobs && (resumes ? "job applications" : "Your job applications")].filter(Boolean);
  return `${things.join(" and ")} from the old address ${resumes === 1 && !jobs ? "is" : "are"} here now. A copy stays at the old address until you delete it there.`;
}
