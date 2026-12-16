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

// Interviews and contacts are small lists on each application.
export const INTERVIEW_KINDS = ["phone", "video", "onsite", "other"];
export const INTERVIEW_KIND_LABELS = { phone: "Phone", video: "Video", onsite: "Onsite", other: "Other" };
const CONTACT_FIELDS = ["name", "role", "contact"];
// Statuses that still need you to chase them: a follow-up on these is "due".
const OPEN_STATUSES = ["wishlist", "applied", "interview"];

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const str = (v) => (typeof v === "string" ? v : "");
const newId = () => Math.random().toString(36).slice(2, 10).padEnd(8, "0");
const isDay = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v);

export const blankJob = (resume = "") => ({
  id: newId(),
  status: "wishlist",
  ...Object.fromEntries(FIELDS.map((k) => [k, ""])),
  resume,
  followUp: "",
  interviews: [],
  contacts: [],
});
export const blankInterview = () => ({ id: newId(), when: "", kind: "phone", notes: "" });
export const blankContact = () => ({ id: newId(), name: "", role: "", contact: "" });

// Keeps objects only, gives each a unique id, and keeps known string fields.
function normalizeList(raw, build) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  return raw.filter(isObject).map((item) => {
    let id = str(item.id);
    while (!id || seen.has(id)) id = newId();
    seen.add(id);
    return { id, ...build(item) };
  });
}
const normalizeInterviews = (raw) =>
  normalizeList(raw, (i) => ({
    when: /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/.test(str(i.when)) ? i.when : "",
    kind: INTERVIEW_KINDS.includes(i.kind) ? i.kind : "other",
    notes: str(i.notes),
  }));
const normalizeContacts = (raw) => normalizeList(raw, (c) => Object.fromEntries(CONTACT_FIELDS.map((k) => [k, str(c[k])])));

export function normalizeJobs(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  return raw.filter(isObject).flatMap((item) => {
    const id = str(item.id);
    if (!id || seen.has(id)) return [];
    seen.add(id);
    const job = { id, status: STATUSES.includes(item.status) ? item.status : "wishlist" };
    for (const k of FIELDS) job[k] = str(item[k]);
    job.followUp = isDay(str(item.followUp)) ? item.followUp : "";
    job.interviews = normalizeInterviews(item.interviews);
    job.contacts = normalizeContacts(item.contacts);
    return [job];
  });
}

// A follow-up date on or before today, on an application that's still open.
export const followUpDue = (job, today) => Boolean(job.followUp) && OPEN_STATUSES.includes(job.status) && job.followUp <= today;
export const today = (now = new Date()) =>
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

// Soonest follow-up first; ones without a date keep their order at the end.
export const sortByFollowUp = (jobs) =>
  jobs
    .map((job, at) => ({ job, at }))
    .sort((a, b) => {
      const x = a.job.followUp || "~";
      const y = b.job.followUp || "~";
      return x < y ? -1 : x > y ? 1 : a.at - b.at;
    })
    .map(({ job }) => job);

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
// `resumeName(id)`: the resume's name for the "Resume" column (the stored value is an internal id).
export function applicationsCsv(jobs, resumeName = (id) => id) {
  const rows = [
    ["Company", "Role", "Status", "Date", "Link", "Resume", "Notes", "Follow up", "Interviews", "Contacts"],
    ...jobs.map((j) => [
      j.company,
      j.role,
      STATUS_LABELS[j.status] ?? j.status,
      j.date,
      j.link,
      resumeName(j.resume) ?? "",
      j.notes,
      j.followUp ?? "",
      (j.interviews ?? [])
        .map((i) => [`${i.when.replace("T", " ")} ${INTERVIEW_KIND_LABELS[i.kind] ?? i.kind}`.trim(), i.notes].filter(Boolean).join(": "))
        .join("; "),
      (j.contacts ?? [])
        .map((c) => [c.name, c.role && `(${c.role})`, c.contact].filter(Boolean).join(" "))
        .join("; "),
    ]),
  ];
  // A leading byte order mark makes Excel read the file as UTF-8 (names in any script).
  return { filename: "applications.csv", text: "\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n" };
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
