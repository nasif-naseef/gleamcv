import { useCallback, useState } from "react";

// When the last backup was made: a download of the backup file, or a save to
// the person's own file. Kept as a date in localStorage, so the Saved screen
// and the quiet line under the bar can say "Last backup: 3 Dec".
export const BACKUP_KEY = "shortlist:backup:at";

export function lastBackup(storage = window.localStorage) {
  try {
    const text = storage.getItem(BACKUP_KEY);
    if (!text) return null;
    const at = new Date(text);
    return Number.isNaN(at.getTime()) ? null : at;
  } catch {
    return null;
  }
}

export function recordBackup(now = new Date(), storage = window.localStorage) {
  try {
    storage.setItem(BACKUP_KEY, now.toISOString());
  } catch {
    // Not recorded: the backup itself still happened.
  }
  return now;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

// "Last backup: never." / "today" / "yesterday" / "3 Dec" / "3 Dec 2025".
export function backupLine(at, now = new Date()) {
  if (!at) return "Last backup: never. This browser holds your only copy.";
  const days = Math.round((startOfDay(now) - startOfDay(at)) / 86400000);
  if (days <= 0) return "Last backup: today.";
  if (days === 1) return "Last backup: yesterday.";
  return `Last backup: ${at.getDate()} ${MONTHS[at.getMonth()]}${at.getFullYear() === now.getFullYear() ? "" : ` ${at.getFullYear()}`}.`;
}

// Hands a text file to the browser's download.
export function downloadText(filename, text, type = "application/json") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = Object.assign(document.createElement("a"), { href: url, download: filename });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function useBackupDate() {
  const [at, setAt] = useState(() => lastBackup());
  const mark = useCallback((now = new Date()) => setAt(recordBackup(now)), []);
  return { at, mark, line: backupLine(at) };
}
