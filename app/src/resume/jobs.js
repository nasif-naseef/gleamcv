// The job tracker: applications across all resumes, kept in this browser.
import { useCallback, useMemo, useRef, useState } from "react";

export const JOBS_KEY = "jobs:v1";
import { blankContact, blankInterview, blankJob, mergeJobs, normalizeJobs } from "./applications.js";
import { browserStore } from "./browserStore.js";
import { heldCopy } from "./store.js";
import { useSaved } from "./useSaved.js";

export {
  STATUSES,
  STATUS_LABELS,
  blankJob,
  normalizeJobs,
  APPLICATIONS_FORMAT,
  applicationsFile,
  applicationsCsv,
  parseApplications,
  mergeJobs,
  INTERVIEW_KINDS,
  INTERVIEW_KIND_LABELS,
  blankInterview,
  blankContact,
  followUpDue,
  sortByFollowUp,
  today,
} from "./applications.js";

export const loadJobs = (storage = window.localStorage) => readJobs(storage).jobs;

// The list and the version it was read at (browserStore.js), like readResume.
export function readJobs(storage = window.localStorage) {
  const saved = browserStore(storage).load(JOBS_KEY);
  let jobs;
  try {
    jobs = normalizeJobs(saved?.value ?? null);
  } catch {
    jobs = [];
  }
  return { jobs, version: saved ? saved.version : null };
}

export const saveJobs = (jobs, storage = window.localStorage) => browserStore(storage).save(JOBS_KEY, jobs).ok;

// An application with nothing typed in: removed without an undo.
export const isBlankJob = (job) =>
  !job.company.trim() &&
  !job.role.trim() &&
  !job.notes.trim() &&
  !job.link.trim() &&
  !job.ad.trim() &&
  !job.followUp &&
  !job.interviews.length &&
  !job.contacts.length;

// An interview or contact on an application: `list` is "interviews" or "contacts".
const ITEM_BLANKS = { interviews: blankInterview, contacts: blankContact };
const ITEM_LABELS = { interviews: "Interview removed", contacts: "Contact removed" };
const isBlankItem = (item) => Object.entries(item).every(([k, v]) => k === "id" || k === "kind" || !String(v).trim());
const mapItems = (jobId, list, fn) => (jobs) => jobs.map((j) => (j.id === jobId ? { ...j, [list]: fn(j[list]) } : j));

// `locked` and `onStale` work as useResume's (an older tab that met a newer list).
export function useJobs({ locked = false, onStale } = {}) {
  const [first] = useState(() => {
    const { jobs: read, version } = readJobs();
    return { read, copy: heldCopy(browserStore(window.localStorage), JOBS_KEY, version) };
  });
  const [jobs, setJobs] = useState(first.read);
  // An empty list nobody has touched is not written (see useResume).
  const opened = useRef(jobs);
  const saved = useSaved(first.copy, jobs, {
    locked,
    onStale,
    skip: (list) => list === opened.current && !list.length && window.localStorage.getItem(JOBS_KEY) === null,
  });
  // The whole list, replaced (loading the newer copy another tab saved).
  const replaceJobs = useCallback((next) => setJobs(normalizeJobs(next)), []);

  // Newest first: the one you just added is the one you're about to fill in.
  const add = useCallback((resume) => {
    const job = blankJob(resume);
    setJobs((list) => [job, ...list]);
    return job.id;
  }, []);
  const update = useCallback(
    (id, field, value) => setJobs((list) => list.map((j) => (j.id === id ? { ...j, [field]: value } : j))),
    []
  );
  // The last removed application, kept for a few seconds so the removal can be
  // undone. Read from render, not inside an updater (StrictMode runs those twice).
  const [removed, setRemoved] = useState(null);
  const remove = useCallback(
    (id) => {
      const at = jobs.findIndex((j) => j.id === id);
      if (at === -1) return;
      setRemoved(isBlankJob(jobs[at]) ? null : { section: "application", label: "Application removed", job: jobs[at], at });
      setJobs((list) => list.filter((j) => j.id !== id));
    },
    [jobs]
  );
  const undoRemove = useCallback(() => {
    if (!removed) return;
    setRemoved(null);
    if (removed.item) {
      const { jobId, list, item, at } = removed;
      setJobs(mapItems(jobId, list, (items) => (items.some((i) => i.id === item.id) ? items : [...items.slice(0, at), item, ...items.slice(at)])));
      return;
    }
    const { job, at } = removed;
    setJobs((list) => (list.some((j) => j.id === job.id) ? list : [...list.slice(0, at), job, ...list.slice(at)]));
  }, [removed]);
  const dismissUndo = useCallback(() => setRemoved(null), []);

  const addItem = useCallback((jobId, list) => {
    const item = ITEM_BLANKS[list]();
    setJobs(mapItems(jobId, list, (items) => [...items, item]));
    return item.id;
  }, []);
  const updateItem = useCallback(
    (jobId, list, itemId, field, value) =>
      setJobs(mapItems(jobId, list, (items) => items.map((i) => (i.id === itemId ? { ...i, [field]: value } : i)))),
    []
  );
  // Same undo as a whole application: one toast, the last removal only.
  const removeItem = useCallback(
    (jobId, list, itemId) => {
      const items = jobs.find((j) => j.id === jobId)?.[list] ?? [];
      const at = items.findIndex((i) => i.id === itemId);
      if (at === -1) return;
      setRemoved(isBlankItem(items[at]) ? null : { section: "application", label: ITEM_LABELS[list], jobId, list, item: items[at], at });
      setJobs(mapItems(jobId, list, (items) => items.filter((i) => i.id !== itemId)));
    },
    [jobs]
  );
  // Merges outside the updater so the counts can be returned (StrictMode runs updaters twice).
  const importJobs = useCallback(
    (incoming) => {
      const result = mergeJobs(jobs, incoming);
      setJobs(result.jobs);
      return result;
    },
    [jobs]
  );

  return useMemo(
    () => ({ jobs, saved, removed, add, update, remove, undoRemove, dismissUndo, importJobs, addItem, updateItem, removeItem, replaceJobs }),
    [jobs, saved, removed, add, update, remove, undoRemove, dismissUndo, importJobs, addItem, updateItem, removeItem, replaceJobs]
  );
}
