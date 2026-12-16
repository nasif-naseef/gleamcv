// What to do next on an application, for the list: the soonest interview still to come, else the
// follow-up date, else nothing. Pure, so the list order is testable.
import { STATUS_LABELS } from "../../resume/applications.js";

const CLOSED = ["offer", "rejected"];
const dayOf = (when) => when.slice(0, 10);
const label = (day, time) => {
  const d = new Date(`${day}T00:00:00`);
  const text = Number.isNaN(d.getTime()) ? day : d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  return time ? `${text}, ${time}` : text;
};

// { at: "2026-12-18T10:30" | "2026-12-21" | "", text }. `now` is "YYYY-MM-DDTHH:MM" in local time.
export function nextThing(job, now) {
  const today = dayOf(now);
  if (CLOSED.includes(job.status) || (job.status === "rejected")) return { at: "", text: job.date ? `${STATUS_LABELS[job.status]}, ${label(job.date)}` : STATUS_LABELS[job.status] };
  const coming = (job.interviews ?? [])
    .filter((i) => i.when && (i.when.includes("T") ? i.when >= now : i.when >= today))
    .sort((a, b) => (a.when < b.when ? -1 : 1))[0];
  const follow = job.followUp;
  if (coming && (!follow || dayOf(coming.when) <= follow)) {
    return { at: coming.when, text: `Interview, ${label(dayOf(coming.when), coming.when.includes("T") ? coming.when.slice(11, 16) : "")}` };
  }
  if (follow) return { at: follow, text: follow <= today ? `Follow up now (was ${label(follow)})` : `Follow up on ${label(follow)}` };
  if (job.date) return { at: "", text: `${STATUS_LABELS[job.status]}, ${label(job.date)}` };
  return { at: "", text: STATUS_LABELS[job.status] };
}

// Soonest first; applications with nothing to do next keep their order after those; closed ones last.
export function byNextThing(jobs, now) {
  return jobs
    .map((job, i) => ({ job, i, n: nextThing(job, now), closed: CLOSED.includes(job.status) }))
    .sort((a, b) => a.closed - b.closed || (a.n.at && b.n.at ? (a.n.at < b.n.at ? -1 : a.n.at > b.n.at ? 1 : 0) : !!b.n.at - !!a.n.at) || a.i - b.i)
    .map(({ job, n }) => ({ job, next: n }));
}

export const nowLocal = (d = new Date()) => {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};
