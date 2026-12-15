// The job tracker: applications across all resumes, kept in this browser.
import { useCallback, useEffect, useMemo, useState } from "react";

export const JOBS_KEY = "jobs:v1";
import { blankJob, mergeJobs, normalizeJobs } from "./applications.js";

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
} from "./applications.js";

export function loadJobs(storage = window.localStorage) {
  try {
    return normalizeJobs(JSON.parse(storage.getItem(JOBS_KEY)));
  } catch {
    return [];
  }
}

export function saveJobs(jobs, storage = window.localStorage) {
  try {
    storage.setItem(JOBS_KEY, JSON.stringify(jobs));
    return true;
  } catch {
    return false;
  }
}

// An application with nothing typed in: removed without an undo.
export const isBlankJob = (job) => !job.company.trim() && !job.role.trim() && !job.notes.trim() && !job.link.trim() && !job.ad.trim();

export function useJobs() {
  const [jobs, setJobs] = useState(() => loadJobs());
  const [saved, setSaved] = useState(true);
  useEffect(() => setSaved(saveJobs(jobs)), [jobs]);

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
    const { job, at } = removed;
    setRemoved(null);
    setJobs((list) => (list.some((j) => j.id === job.id) ? list : [...list.slice(0, at), job, ...list.slice(at)]));
  }, [removed]);
  const dismissUndo = useCallback(() => setRemoved(null), []);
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
    () => ({ jobs, saved, removed, add, update, remove, undoRemove, dismissUndo, importJobs }),
    [jobs, saved, removed, add, update, remove, undoRemove, dismissUndo, importJobs]
  );
}
