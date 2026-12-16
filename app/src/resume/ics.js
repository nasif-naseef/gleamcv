// A calendar file (RFC 5545) for interviews and follow-ups, made in the browser: no server and no
// tracking. Times are "floating": the calendar app shows them in the person's own time zone, as typed.
import { INTERVIEW_KIND_LABELS } from "./applications.js";

// TEXT values escape backslash, semicolon, comma and line breaks.
export const icsText = (value) =>
  String(value ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n");

// Lines are at most 75 octets, longer ones continue after CRLF and a space. Cuts fall between
// characters, never inside one.
export function fold(line) {
  const enc = new TextEncoder();
  const out = [];
  let current = "";
  let size = 0;
  let limit = 75;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (size + n > limit) {
      out.push(current);
      current = "";
      size = 0;
      limit = 74; // the leading space counts
    }
    current += ch;
    size += n;
  }
  out.push(current);
  return out.join("\r\n ");
}

const stamp = (now) => now.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
const compactDay = (day) => day.replace(/-/g, "");
const addDay = (day) => {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};
const addHour = (when) => {
  const d = new Date(`${when}:00Z`);
  d.setUTCHours(d.getUTCHours() + 1);
  return d.toISOString().slice(0, 16);
};
const title = (job) => [job.role, job.company].filter((v) => v && v.trim()).join(" at ") || "Job application";

// The events one application has: each interview with a date, and the follow-up date.
export function jobEvents(job) {
  const events = [];
  for (const i of job.interviews ?? []) {
    if (!i.when) continue;
    const kind = INTERVIEW_KIND_LABELS[i.kind] ?? "";
    const timed = i.when.includes("T");
    events.push({
      uid: `${job.id}-${i.id}@shortlist`,
      summary: `Interview${kind ? ` (${kind.toLowerCase()})` : ""}: ${title(job)}`,
      start: i.when,
      end: timed ? addHour(i.when) : addDay(i.when),
      allDay: !timed,
      description: [i.notes, job.link && `Job ad: ${job.link}`].filter(Boolean).join("\n"),
      url: job.link,
    });
  }
  if (job.followUp) {
    events.push({
      uid: `${job.id}-follow-up@shortlist`,
      summary: `Follow up: ${title(job)}`,
      start: job.followUp,
      end: addDay(job.followUp),
      allDay: true,
      description: [job.notes, job.link && `Job ad: ${job.link}`].filter(Boolean).join("\n"),
      url: job.link,
    });
  }
  return events;
}

const when = (value, allDay, name) => (allDay ? `${name};VALUE=DATE:${compactDay(value)}` : `${name}:${compactDay(value.slice(0, 10))}T${value.slice(11, 13)}${value.slice(14, 16)}00`);

// { filename, text, count }: one calendar file for the given applications (all of them by default).
export function calendarFile(jobs, { now = new Date(), name = "applications" } = {}) {
  const events = jobs.flatMap(jobEvents);
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Shortlist//Applications//EN", "CALSCALE:GREGORIAN"];
  for (const e of events) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${e.uid}`,
      `DTSTAMP:${stamp(now)}`,
      when(e.start, e.allDay, "DTSTART"),
      when(e.end, e.allDay, "DTEND"),
      `SUMMARY:${icsText(e.summary)}`
    );
    if (e.description) lines.push(`DESCRIPTION:${icsText(e.description)}`);
    if (e.url && /^https?:\/\//i.test(e.url)) lines.push(`URL:${e.url.replace(/[\r\n]/g, "")}`);
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return { filename: `${name}.ics`, text: lines.map(fold).join("\r\n") + "\r\n", count: events.length };
}
