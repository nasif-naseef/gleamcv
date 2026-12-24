// The editor's side of a move from an old address (move.js says how a move works), kept small because
// the editor loads it on every visit: the keys a move leaves, whether this visit has a move to take in,
// and what the editor says and asks afterwards. move.js itself loads only when hasMoveToTake() is true.
export const MOVE_PREFIX = "#move=";
// On the editor: the moves already taken in, so a repeated one adds nothing.
export const MOVED_IN_KEY = "shortlist:moved-in";
// On the editor: set once the leftovers of the first, two-tab move are tidied.
export const TIDIED_KEY = "shortlist:moved-tidied";

// Whether takeMove (move.js) has anything to do: a move in the address, or the earlier two-tab move's
// leftovers not tidied yet. Throws when storage is blocked, as takeMove would.
export const hasMoveToTake = (win = window, storage = win.localStorage) =>
  win.location.hash.startsWith(MOVE_PREFIX) || Boolean(storage.getItem(MOVED_IN_KEY) && !storage.getItem(TIDIED_KEY));

// Set by move.js on the visit that took a move in. pending: a move that arrived with no sign of who
// sent it, waiting for the person's answer (ui/Banners.jsx). notice: what was added.
export const moveState = { pending: null, notice: null };

export const pendingMove = () => (moveState.pending ? { resumes: moveState.pending.payload.resumes.length } : null);

// What the editor says after taking in a move, on that one visit: the address
// no longer carries the move, so a reload shows nothing.
export function movedNotice() {
  if (!moveState.notice) return null;
  const { resumes, jobs, full } = moveState.notice;
  if (full) return `${resumes ? `${resumes} of your resumes came from the old address, but the rest did not fit:` : "Your resumes from the old address did not come across:"} this browser has no more room. Free some space, then open GleamCV from the old address again to add the rest. Nothing was removed there.`;
  const things = [resumes && (resumes === 1 ? "Your resume" : "Your resumes"), jobs && (resumes ? "job applications" : "Your job applications")].filter(Boolean);
  return `${things.join(" and ")} from the old address ${resumes === 1 && !jobs ? "is" : "are"} here now. A copy stays at the old address until you delete it there.`;
}
