// The applications data: the fields, the statuses and the applications.json
// file, with no browser or React in it, so the engine (and agents through its
// MCP tools) read and write applications exactly as the editor does.
export const STATUSES = ["wishlist", "applied", "interview", "offer", "rejected"];
export const STATUS_LABELS = {
  wishlist: "Wishlist",
  applied: "Applied",
  interview: "Interview",
  offer: "Offer",
  rejected: "Rejected",
};
// `ad` is the job ad's text, kept on the application for the keyword match.
const FIELDS = ["company", "role", "date", "link", "notes", "resume", "ad"];

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const str = (v) => (typeof v === "string" ? v : "");

export const blankJob = (resume = "") => ({
  id: Math.random().toString(36).slice(2, 10),
  status: "wishlist",
  ...Object.fromEntries(FIELDS.map((k) => [k, ""])),
  resume,
});

export function normalizeJobs(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  return raw.filter(isObject).flatMap((item) => {
    const id = str(item.id);
    if (!id || seen.has(id)) return [];
    seen.add(id);
    const job = { id, status: STATUSES.includes(item.status) ? item.status : "wishlist" };
    for (const k of FIELDS) job[k] = str(item[k]);
    return [job];
  });
}

// ---- the applications file ----
// The same items in a versioned wrapper. The Shortlist plugin's
// track-applications skill writes this file, so agents and the editor share it.
export const APPLICATIONS_FORMAT = "shortlist-applications";

export function applicationsFile(jobs) {
  return {
    filename: "applications.json",
    text: JSON.stringify({ format: APPLICATIONS_FORMAT, version: 1, applications: jobs }, null, 2) + "\n",
  };
}

// A spreadsheet copy (the job ad's text stays out). Cells that start like a
// formula get a leading apostrophe, so opening the file can't run one.
const cell = (value) => {
  const text = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};
export function applicationsCsv(jobs) {
  const rows = [
    ["Company", "Role", "Status", "Date", "Link", "Resume", "Notes"],
    ...jobs.map((j) => [j.company, j.role, STATUS_LABELS[j.status] ?? j.status, j.date, j.link, j.resume, j.notes]),
  ];
  return { filename: "applications.csv", text: rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n" };
}

export function parseApplications(text) {
  let data;
  try {
    data = JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch {
    throw new Error("That file isn't an applications file: it isn't valid JSON.");
  }
  const list = isObject(data) && data.format === APPLICATIONS_FORMAT ? data.applications : data;
  if (!Array.isArray(list)) throw new Error("That file isn't an applications file.");
  const jobs = normalizeJobs(list);
  if (jobs.length === 0) throw new Error("That file has no applications in it.");
  return jobs;
}

// Adds the applications that aren't here yet; never changes one that is, so
// opening a file twice, or an older copy, can't undo your edits.
export function mergeJobs(current, incoming) {
  const have = new Set(current.map((j) => j.id));
  const added = incoming.filter((j) => !have.has(j.id));
  return { jobs: [...added, ...current], added: added.length, skipped: incoming.length - added.length };
}
