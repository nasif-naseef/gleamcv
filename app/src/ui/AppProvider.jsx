import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useReactToPrint } from "react-to-print";
import { AppContext } from "./context";
import { useNav } from "./nav";
import { useScheme } from "./theme";
import { applyTint, tintFor } from "./tint";
import { useReview } from "./useReview";
import { useChangeLog } from "./useChangeLog";
import { removedLabel } from "./sections";
import { AUDIENCES, audienceFor } from "./audience";
import { useStaleLock } from "./safety/stale";
import { useKeepAfterFirstEdit } from "./safety/persist";
import { downloadText, useBackupDate } from "./safety/backup";
import { useFileSave } from "./safety/fileSave";
import { movedNotice } from "../move";
import { useResume } from "../resume/useResume";
import { JOBS_KEY, loadJobs, useJobs } from "../resume/jobs";
import { useLiveAvailable, useLiveSession } from "../resume/live";
import { getMode } from "../resume/modes";
import { paperFor, pageStyle } from "../resume/paper";
import { INDEX_KEY, backupFile, createResume, deleteResumeWithUndo, describe, importResume, jsonResumeFile, keyFor, loadIndex, parseBackup, plainTextFile, renameResume, reviewKey, saveIndex, undeleteResume, wordSource } from "../resume/library";
import { isLetterEmpty, isResumeEmpty, loadResume } from "../resume/model";

// "Jane Doe (copy)": a duplicate is named after what it was copied from.
const copyName = (index, from, onScreen) => `${describe(index.items.find((i) => i.id === from), window.localStorage, onScreen).title} (copy)`;

// The list of resumes and which one is open. The editor under it is keyed by
// the open resume, so every switch, delete and undo starts from storage.
function useLibrary(lock) {
  const [index, setIndex] = useState(() => loadIndex());
  const [deleted, setDeleted] = useState(null); // the last deleted resume, for undo
  const [generation, setGeneration] = useState(0);
  const dismissDeleted = useCallback(() => setDeleted(null), []);
  // The list is written once it has changed (or already existed), not on the
  // first visit: nothing saved yet means the Start screen still comes first.
  const opened = useRef(index);
  useEffect(() => {
    if (lock.locked) return;
    if (index === opened.current && window.localStorage.getItem(INDEX_KEY) === null) return;
    saveIndex(index);
  }, [index, lock.locked]);

  // create and remove write storage, so they run here, once, not inside an
  // updater (StrictMode calls updaters twice).
  const library = useMemo(
    () => ({
      index,
      open: (id) => setIndex((i) => ({ ...i, active: id })),
      // Returns false when there was no room for a copy. `onScreen`: the resume on screen, for a
      // copy made while the last write failed and the stored copy is behind.
      create: (from, onScreen) => {
        const next = createResume(index, from ? { from, name: copyName(index, from, onScreen), resume: onScreen } : {});
        if (next === index) return false;
        setIndex(next);
        return true;
      },
      // A copy of `onScreen` kept in the list without opening it (Clear leaves the old resume here).
      keepCopy: (name, onScreen) => {
        const next = createResume(index, { name, resume: onScreen });
        if (next === index) return false;
        setIndex({ ...next, active: index.active });
        return true;
      },
      rename: (id, name) => setIndex((i) => renameResume(i, id, name)),
      remove: (id) => {
        const result = deleteResumeWithUndo(index, id);
        setDeleted(result.deleted);
        setIndex(result.index);
        setGeneration((g) => g + 1);
      },
      deleted,
      undoDelete: () => {
        if (!deleted) return;
        setIndex(undeleteResume(index, deleted));
        setDeleted(null);
        setGeneration((g) => g + 1);
      },
      dismissDeleted,
      // Re-reads the list another tab saved.
      reload: () => {
        setIndex(loadIndex());
        setGeneration((g) => g + 1);
      },
      // Each file reads the stored copy of a resume. For the one that is open,
      // pass `current` (the resume on screen): when the device is full, the
      // stored copy is older than what was typed.
      backup: (id, current) => backupFile(id, index.items.find((i) => i.id === id)?.name ?? "", window.localStorage, current),
      jsonResume: (id, current) => jsonResumeFile(id, index.items.find((i) => i.id === id)?.name ?? "", window.localStorage, current),
      plainText: (id, current) => plainTextFile(id, index.items.find((i) => i.id === id)?.name ?? "", window.localStorage, current),
      // The Word writer loads only when it is used, so it stays out of the main bundle.
      word: async (id, current) => {
        const { filename, resume } = wordSource(id, index.items.find((i) => i.id === id)?.name ?? "", window.localStorage, current);
        const [docx, { docxBlob }] = await Promise.all([import("docx"), import("../resume/docx")]);
        return { filename, blob: await docxBlob(resume, docx) };
      },
      // Throws with a message for the person if the file is not usable.
      restore: (text) => setIndex(importResume(index, parseBackup(text))),
      describe: (item) => describe(item),
    }),
    [index, deleted, dismissDeleted]
  );
  return { library, generation };
}

let toastKey = 0;
const toastKeys = new WeakMap();
const keyOf = (object) => {
  if (!toastKeys.has(object)) toastKeys.set(object, ++toastKey);
  return toastKeys.get(object);
};

// The resume that is open, and everything that belongs to it. Remounted (by
// key) when the person switches resume, so every piece of state starts fresh
// from that resume's storage.
// Opens the review once per page load, for the command line's hand-off.
let openedReview = false;

function ResumeScope({ nav, theme, library, indexLock, blocked, children }) {
  const id = library.index.active;
  const storageKey = keyFor(id);
  const resumeLock = useStaleLock(storageKey);
  const jobsLock = useStaleLock(JOBS_KEY);
  const reviewLock = useStaleLock(reviewKey(id));

  const store = useResume(storageKey, { locked: resumeLock.locked });
  const jobs = useJobs({ locked: jobsLock.locked });
  // Every change to the resume, by the person or an AI, for the undo toast and the review.
  const log = useChangeLog(store);
  const review = useReview(id, store, { go: nav.go, log, locked: reviewLock.locked });
  const { resume } = store;

  // The tab guards read what this tab holds, and load what the other tab saved.
  resumeLock.bind({
    current: () => JSON.stringify(store.resume),
    load: () => log.change(loadResume(window.localStorage, storageKey), { skip: true }),
  });
  jobsLock.bind({ current: () => JSON.stringify(jobs.jobs), load: () => jobs.replaceJobs(loadJobs()) });
  reviewLock.bind({ current: review.snapshot, load: review.reload });
  indexLock.bind({ current: () => JSON.stringify(library.index), load: () => library.reload() });

  // "Connect your AI": an agent's edits arrive as changes to keep or undo.
  const liveInfo = useLiveAvailable();
  const session = useLiveSession({ key: storageKey, resume, onAgentEdit: review.applyAgentEdit });

  // A resume the command line opened with an earlier version beside it: the changes come first.
  useEffect(() => {
    if (openedReview || !window.__SHORTLIST_IMPORT__ || !review.count || !nav.view.startsWith("write")) return;
    openedReview = true;
    nav.go("review", {}, { replace: true });
  }, [review.count, nav]);

  // ---- the page: printing, length, colour ----
  const isLetter = nav.view === "letter";
  const previewRef = useRef(null);
  const [pages, setPages] = useState(1);
  // A resume to show on the page in place of the real one while a choice is hovered or
  // focused (Start shows each audience's template). Never saved; null when not peeking.
  const [peek, setPeek] = useState(null);
  // True while an old resume is being checked part by part (Import): the page then shows only what was confirmed.
  const [importing, setImporting] = useState(false);
  const name = resume.info.name.trim();
  const paper = paperFor(resume);
  const documentTitle = isLetter ? `${name || "Cover"} – cover letter` : name || "Resume";
  const print = useReactToPrint({ contentRef: previewRef, documentTitle, pageStyle: pageStyle(paper.id) });
  const empty = isLetter ? isLetterEmpty(resume) : isResumeEmpty(resume);
  // Ctrl or Cmd+P would print the whole editor; print just the resume instead.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "p") {
        e.preventDefault();
        if (!empty) print();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [empty, print]);

  // The room and the glass take their colour from the resume's.
  useLayoutEffect(() => {
    applyTint(tintFor(resume.theme.primary));
  }, [resume.theme.primary]);

  // ---- keeping work safe ----
  useKeepAfterFirstEdit(resume, isResumeEmpty);
  const backup = useBackupDate();
  const person = library.index.items.find((i) => i.id === id);
  const fileSave = useFileSave({
    id,
    version: resume,
    read: () => library.backup(id, resume),
    onWrite: backup.mark,
  });
  // The backup is of what is on screen, not of the last copy that reached
  // storage (which is older when the device is full).
  const [backedUp, setBackedUp] = useState(null); // the version of the resume the last backup file held
  const backupNow = useCallback(() => {
    const { filename, text } = library.backup(id, resume);
    downloadText(filename, text);
    backup.mark();
    setBackedUp(resume);
  }, [library, id, resume, backup]);

  // A number that goes up a moment after the last edit has been kept: the logo shows it.
  const [saveCount, setSaveCount] = useState(0);
  const opened = useRef(resume);
  useEffect(() => {
    if (resume === opened.current || store.saved === false || resumeLock.locked) return undefined;
    const t = setTimeout(() => setSaveCount((n) => n + 1), 1200);
    return () => clearTimeout(t);
  }, [resume, store.saved, resumeLock.locked]);

  const resumeRef = useRef(resume);
  resumeRef.current = resume;

  // ---- toasts: one undo, and plain messages ----
  const [message, setMessage] = useState(null);
  const toast = useCallback((text, action) => setMessage({ key: ++toastKey, text, action }), []);
  const dismissMessage = useCallback(() => setMessage(null), []);
  // The visit that brought resumes over from the old address says so, once.
  useEffect(() => {
    const text = movedNotice();
    if (text) toast(text);
  }, [toast]);
  // One undo at a time: a new removal replaces the older undo.
  const { removed: entryRemoved, dismissUndo: dismissEntry } = store;
  const { removed: jobRemoved, dismissUndo: dismissJob } = jobs;
  const { dismissDeleted } = library;
  const { toast: changeToast, dismissToast: dismissChange } = log;
  useEffect(() => {
    if (!entryRemoved) return;
    dismissJob();
    dismissDeleted();
    dismissChange();
  }, [entryRemoved, dismissJob, dismissDeleted, dismissChange]);
  useEffect(() => {
    if (!changeToast) return;
    dismissEntry();
    dismissJob();
    dismissDeleted();
  }, [changeToast, dismissEntry, dismissJob, dismissDeleted]);
  useEffect(() => {
    if (!jobRemoved) return;
    dismissEntry();
    dismissDeleted();
    dismissChange();
  }, [jobRemoved, dismissEntry, dismissDeleted, dismissChange]);
  // An AI's edit, or an undo, from the change log: Undo takes back that one step and keeps what was typed since.
  const undoChange = () => log.undoToast().then((done) => done || toast("That was changed again since, so there is nothing to undo."));
  const undo = changeToast
    ? { removed: changeToast, onUndo: undoChange, onDismiss: dismissChange }
    : entryRemoved
      ? { removed: entryRemoved, onUndo: store.undoRemove, onDismiss: dismissEntry }
      : jobRemoved
        ? { removed: jobRemoved, onUndo: jobs.undoRemove, onDismiss: dismissJob }
        : { removed: library.deleted, onUndo: library.undoDelete, onDismiss: dismissDeleted };
  const undoItem = undo.removed
    ? { key: keyOf(undo.removed), text: undo.removed.label ?? removedLabel(undo.removed.section), action: { label: "Undo", onClick: undo.onUndo }, onDismiss: undo.onDismiss }
    : null;
  const undoRef = useRef(null);
  undoRef.current = undoItem;
  // Ctrl or Cmd+Z undoes what the toast offers, outside text fields (inside one it is the browser's own).
  useEffect(() => {
    const onKey = (e) => {
      if (e.defaultPrevented || e.key.toLowerCase() !== "z" || !(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey) return;
      if (e.target.closest?.("input, textarea, select, [contenteditable]:not([contenteditable=false])")) return;
      const item = undoRef.current;
      if (!item) return;
      e.preventDefault();
      item.action.onClick();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // ---- the answer to "What is this resume for?" ----
  const audience = {
    mode: resume.mode,
    label: getMode(resume.mode).label,
    choice: audienceFor(resume.mode),
    choices: AUDIENCES,
    // A custom section order is kept; the toast offers the new audience's order, and that can be undone.
    choose: (mode) => {
      const mine = resume.sections?.order;
      store.setMode(mode);
      if (!mine || mode === resume.mode) return;
      toast("Your section order is kept.", {
        label: "Use its order",
        onClick: () => {
          const current = resumeRef.current;
          store.replaceResume({ ...current, sections: { ...current.sections, order: null } });
          toast("Section order reset.", { label: "Undo", onClick: () => store.replaceResume({ ...resumeRef.current, sections: { ...resumeRef.current.sections, order: mine } }) });
        },
      });
    },
  };

  // ---- what the bar says about saving ----
  const stale = [
    resumeLock.locked && { what: "resume", lock: resumeLock, text: "This resume was changed in another tab. This tab has stopped saving so nothing is lost." },
    jobsLock.locked && { what: "jobs", lock: jobsLock, text: "Your job list was changed in another tab. This tab has stopped saving it." },
    reviewLock.locked && { what: "review", lock: reviewLock, text: "The changes waiting for your review were changed in another tab. This tab has stopped saving them." },
    indexLock.locked && { what: "resumes", lock: indexLock, text: "Your list of resumes was changed in another tab. This tab has stopped saving it." },
  ].filter(Boolean);
  const saveState = stale.length ? "stale" : blocked ? "memory" : store.saved === false || jobs.saved === false ? "failed" : "saved";
  const savedLine = {
    saved: "Saved on this device",
    stale: "Not saving: changed in another tab",
    memory: "Not kept: storage is blocked",
    failed: "Not saved: device is full",
  }[saveState];

  const app = {
    // the resume and every editing action (see resume/useResume.js)
    ...store,
    id,
    name: person?.name ?? "",
    // What the resume is called: its own name, else the person's, else a plain placeholder.
    resumeTitle: (person?.name ?? "").trim() || resume.info.name.trim() || "Untitled resume",
    // other state
    library,
    jobs,
    review,
    live: { ...liveInfo, ...session },
    liveAvailable: Boolean(liveInfo || session.mcp),
    audience,
    theme,
    // where we are
    view: nav.view,
    params: nav.params,
    section: nav.section,
    go: nav.go,
    moves: nav.moves,
    consumeFocus: nav.consumeFocus,
    newResume: () => {
      library.create();
      nav.go("start");
    },
    // the page
    previewRef,
    peek,
    setPeek,
    importing,
    setImporting,
    paper,
    pages,
    setPages,
    isLetter,
    empty,
    // A blank sheet is never printed: say why instead.
    print: () => (empty ? toast("There is nothing on your page yet. Add your name and one job or school, then save.") : print()),
    savePdf: () => nav.go("check"),
    // messages
    toast,
    toasts: { undo: undoItem, message, dismissMessage },
    // keeping work safe
    saveState,
    savedLine,
    saveCount,
    // The logo's lit bar steps out and back once (the Saved screen asks for it).
    bumpSaved: () => setSaveCount((n) => n + 1),
    safety: {
      blocked,
      stale,
      lastBackup: backup.at,
      backupLine: backup.line,
      backupNow,
      // Whether the backup file made last holds what is on screen (an edit after it makes this false).
      backedUp: backedUp === resume,
      file: fileSave,
    },
  };
  return <AppContext.Provider value={app}>{children}</AppContext.Provider>;
}

// The state that does not belong to one resume (where we are, light or dark,
// the list of resumes), then the open resume under it.
export default function AppProvider({ initial, blocked = false, children }) {
  const nav = useNav({ initial: initial?.view ?? "write", params: initial?.params });
  const theme = useScheme();
  const indexLock = useStaleLock(INDEX_KEY);
  const { library, generation } = useLibrary(indexLock);
  return (
    <ResumeScope key={`${library.index.active}:${generation}`} nav={nav} theme={theme} library={library} indexLock={indexLock} blocked={blocked}>
      {children}
    </ResumeScope>
  );
}
