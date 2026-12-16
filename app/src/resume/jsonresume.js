// JSON Resume (jsonresume.org, schema v1) into Shortlist's resume shape. Many
// tools export it (other resume builders, LinkedIn exporters, RenderCV
// converters), so reading it lets people bring their data in without retyping.
// Plain data in, plain data out: the result still goes through
// normalizeResume, which has the last word on what's valid.
//
// The rule is "keep every fact, print it somewhere sensible": a field with no
// direct match goes into the nearest description rather than being dropped.

import { safeUrl } from "./model";
import { LANGUAGES, strings } from "./i18n";

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const str = (v) => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");
const list = (v) => (Array.isArray(v) ? v : []);
const objects = (v) => list(v).filter(isObject);
const join = (parts, sep = ", ") => parts.map(str).filter(Boolean).join(sep);
const lines = (...parts) => parts.flat().map(str).filter(Boolean).join("\n");

// A file is JSON Resume if it has its top-level shape. One with Shortlist's
// own keys is a Shortlist file, whatever else it holds (validate then reports
// the stray keys as dropped).
export function isJsonResume(data) {
  if (!isObject(data) || "info" in data || "experience" in data || "format" in data) return false;
  if (typeof data.$schema === "string" && data.$schema.includes("jsonresume")) return true;
  return isObject(data.basics) || Array.isArray(data.work);
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// ISO dates ("2021-03-01", "2021-03", "2021") as the editor writes them
// ("Mar 2021", "2021"). Anything else is kept as written.
export function formatDate(value) {
  const s = str(value);
  const m = s.match(/^(\d{4})(?:-(\d{1,2}))?(?:-\d{1,2})?$/);
  if (!m) return s;
  const month = Number(m[2]);
  return month >= 1 && month <= 12 ? `${MONTHS[month - 1]} ${m[1]}` : m[1];
}

// A start date with no end date means a current role, unless the file says (in
// meta.shortlist.ended) that Shortlist wrote it without an end on purpose.
const dates = (e, ended = false) => {
  const from = formatDate(e.startDate);
  return { from, to: e.endDate ? formatDate(e.endDate) : from && !ended ? "Present" : "" };
};

const profileUrl = (profiles, network, base) => {
  const p = profiles.find((x) => str(x.network).toLowerCase() === network);
  if (!p) return "";
  return str(p.url) || (str(p.username) ? `${base}${str(p.username)}` : "");
};

// JSON Resume has no roles: a promotion is back-to-back work items with the
// same company (and location). Those become one entry with earlier roles.
// A blank company never groups, since it says nothing about the employer.
function groupRoles(jobs) {
  const out = [];
  for (const job of jobs) {
    const last = out[out.length - 1];
    if (last && job.company && job.company === last.company) {
      const { company, ...role } = job;
      (last.roles ??= []).push(role);
    } else out.push(job);
  }
  return out;
}

// Returns { resume, name }: the resume as a raw object for normalizeResume.
export function fromJsonResume(data) {
  const b = isObject(data.basics) ? data.basics : {};
  const loc = isObject(b.location) ? b.location : {};
  const profiles = objects(b.profiles);
  const github = profileUrl(profiles, "github", "https://github.com/");
  const linkedin = profileUrl(profiles, "linkedin", "https://www.linkedin.com/in/");
  // Other profiles (Mastodon, Dribbble, …) have no field of their own; the
  // first one with a URL fills the website slot if that's free.
  const other = profiles.find((p) => !["github", "linkedin"].includes(str(p.network).toLowerCase()) && str(p.url));
  const image = str(b.image);
  const extra = isObject(data.meta) && isObject(data.meta.shortlist) ? data.meta.shortlist : {};
  const endedSet = new Set(list(extra.ended).map(String));
  const ended = (kind, i) => endedSet.has(`${kind}:${i}`);
  const notes = isObject(extra.notes) ? extra.notes : {};
  // Profiles that have no field of their own and weren't placed.
  const placed = new Set([profiles.find((p) => str(p.network).toLowerCase() === "github"), profiles.find((p) => str(p.network).toLowerCase() === "linkedin"), str(b.url) ? null : other].filter(Boolean));
  const skippedProfiles = profiles.filter((p) => !placed.has(p) && (str(p.url) || str(p.username))).map((p) => ({ network: str(p.network), url: str(p.url) || str(p.username) }));

  const resume = {
    mode: "professional",
    info: {
      name: str(b.name),
      subtitle: str(b.label),
      userdesc: str(b.summary),
      email: str(b.email),
      contact: str(b.phone),
      address: join([loc.city, loc.region, loc.countryCode]) || str(loc.address),
      github,
      linkedin,
      portfolio: str(b.url) || str(other?.url),
      // Only an embedded image: the app never loads pictures from other sites.
      photourl: image.startsWith("data:image/") ? image : "",
    },
    experience: groupRoles(
      objects(data.work).map((w, i) => ({
        postname: str(w.position),
        company: join([w.name ?? w.company, w.location]),
        ...dates(w, ended("work", i)),
        expdesc: lines(w.summary, list(w.highlights), w.url),
      }))
    ),
    volunteering: objects(data.volunteer).map((v, i) => ({
      role: str(v.position),
      org: str(v.organization),
      ...dates(v, ended("volunteer", i)),
      desc: lines(v.summary, list(v.highlights), v.url),
    })),
    education: objects(data.education).map((e, i) => ({
      school: str(e.institution),
      course: join([e.studyType, e.area]),
      ...dates(e, ended("education", i)),
      // Notes Shortlist wrote come back as written; courses another tool wrote get their label.
      ach: typeof notes.education?.[i] === "string" ? notes.education[i] : lines(str(e.score) && `Grade: ${str(e.score)}`, list(e.courses).length ? `Courses: ${join(list(e.courses))}` : ""),
    })),
    projects: objects(data.projects).map((p) => ({
      name: str(p.name),
      link: str(p.url),
      tech: join(list(p.keywords)),
      desc: lines(p.description, list(p.highlights)),
    })),
    certificates: objects(data.certificates).map((c) => ({
      name: str(c.name),
      link: str(c.url),
      certified: str(c.issuer),
      desc: formatDate(c.date),
    })),
    languages: objects(data.languages).map((l) => ({ name: str(l.language), level: str(l.fluency) })),
    references: objects(data.references).map((r, i) => ({ name: str(r.name), relation: str(r.reference), email: str(list(extra.references)[i]?.email), phone: str(list(extra.references)[i]?.phone) })),
    // A skill group with keywords stays one tag ("Frontend: React, CSS"), so the group name isn't lost.
    skills: objects(data.skills)
      .map((s) => (list(s.keywords).length ? join([str(s.name) && `${str(s.name)}:`, join(list(s.keywords))], " ") : str(s.name)))
      .filter(Boolean),
    interests: objects(data.interests)
      .map((i) => (list(i.keywords).length ? `${str(i.name)} (${join(list(i.keywords))})` : str(i.name)))
      .filter(Boolean),
    achievements: objects(data.awards)
      .map((a) => join([a.title, a.awarder, formatDate(a.date)]) + (str(a.summary) ? `: ${str(a.summary)}` : ""))
      .filter(Boolean),
    custom: [],
  };

  const publications = objects(data.publications);
  if (publications.length) {
    resume.custom.push({
      id: "custom-pubs",
      title: "Publications",
      entries: publications.map((p) => ({
        title: str(p.name),
        subtitle: str(p.publisher),
        from: formatDate(p.releaseDate),
        to: "",
        desc: lines(p.summary, str(p.url) && `[Link](${str(p.url)})`),
      })),
    });
  }
  // What Shortlist keeps beside the standard fields (the look, the letter, custom sections), when a Shortlist file wrote it.
  for (const key of ["mode", "theme", "sections", "letter"]) if (extra[key] !== undefined) resume[key] = extra[key];
  if (Array.isArray(extra.custom)) resume.custom.push(...extra.custom);
  // What the converter could not place: reported by validate and the app, never silently lost.
  const skipped = skippedProfiles.map((p) => `${p.network || "Profile"}: ${p.url}`);
  if (skippedProfiles.length) resume.jsonResume = { profiles: skippedProfiles };
  return { resume, name: "", skipped };
}

// ---- the other way: Shortlist to JSON Resume ----

// Month names in the page languages written with Latin letters, first letters only, accents removed.
const MONTH_WORDS = Object.entries({
  jan: 1, janv: 1, ene: 1, gen: 1, feb: 2, fev: 2, mar: 3, maa: 3, apr: 4, avr: 4, abr: 4, mai: 5, may: 5, mei: 5, mag: 5, jun: 6, juin: 6, giu: 6,
  jul: 7, juil: 7, lug: 7, aug: 8, aout: 8, ago: 8, sep: 9, set: 9, oct: 10, okt: 10, out: 10, ott: 10, nov: 11, dec: 12, dez: 12, dic: 12,
}).sort((a, b) => b[0].length - a[0].length);

// The words that mean "still going" in every page language, and in the languages without a page translation.
const PRESENT_WORDS = new Set(
  [...Object.keys(LANGUAGES).map((l) => strings(l).present), "present", "current", "now", "ongoing", "至今", "现在", "現在", "目前", "今", "현재", "ปัจจุบัน", "वर्तमान", "aujourd'hui", "actualmente", "attualmente", "atualmente"].map((w) => w.toLowerCase().replace(/[’‘]/g, "'"))
);

// "Mar 2021" as "2021-03", "2021" as "2021". Free text ("Summer 2022") stays as written.
export function isoDate(value) {
  const s = str(value);
  const two = (n) => String(n).padStart(2, "0");
  const month = (n) => (n >= 1 && n <= 12 ? two(n) : null);
  let m = s.match(/^(\d{4})\s*[年년]\s*(\d{1,2})\s*[月월]?$/); // 2021年1月, 2021년 1월
  if (m && month(Number(m[2]))) return `${m[1]}-${month(Number(m[2]))}`;
  m = s.match(/^(\d{4})[-/.](\d{1,2})$/);
  if (m && month(Number(m[2]))) return `${m[1]}-${month(Number(m[2]))}`;
  m = s.match(/^(\d{1,2})[/.](\d{4})$/); // 04/2022
  if (m && month(Number(m[1]))) return `${m[2]}-${month(Number(m[1]))}`;
  m = s.match(/^([\p{L}]+)\.?\s+(\d{4})$/u); // Mar 2021, janv. 2021, März 2021, déc. 2021
  if (m) {
    const word = m[1].normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
    const number = MONTH_WORDS.find(([key]) => word === key || (key.length >= 3 && word.startsWith(key)))?.[1];
    if (number) return `${m[2]}-${two(number)}`;
  }
  return s;
}

const split = (text) => str(text).split("\n").map((l) => l.replace(/^\s*(?:[-•]\s*|\*\s+)/, "").trim()).filter(Boolean);
const csv = (text) => str(text).split(",").map((s) => s.trim()).filter(Boolean);
const isPresent = (to) => PRESENT_WORDS.has(str(to).toLowerCase().replace(/[’‘]/g, "'"));
const end = (to) => (isPresent(to) ? "" : isoDate(to));
// JSON Resume has no place for a field that is empty: leave the key out.
const filled = (v) => (Array.isArray(v) ? v.length > 0 : isObject(v) ? Object.keys(v).length > 0 : str(v) !== "");
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => filled(v)));
const named = (list, key) => list.filter((e) => str(e[key]));

// A normalised Shortlist resume as a JSON Resume (schema v1) object. Custom
// sections, the look (theme, mode) and the cover letter have no field in that
// format and are left out; everything else is kept.
export function toJsonResume(resume) {
  const i = resume.info;
  const link = (value) => safeUrl(value) ?? ""; // only http(s), mailto and tel leave Shortlist
  const profiles = [
    link(i.github) && { network: "GitHub", url: link(i.github) },
    link(i.linkedin) && { network: "LinkedIn", url: link(i.linkedin) },
  ].filter(Boolean);
  // A job, volunteering or study entry with a start and no end that did not mean "present" is recorded, so it comes back the same.
  const ended = [];
  const flatWork = named(resume.experience, "postname").flatMap((e) => [e, ...named(e.roles ?? [], "postname")]);
  flatWork.forEach((r, n) => str(r.from) && !str(r.to) && ended.push(`work:${n}`));
  const flatVolunteer = named(resume.volunteering, "role");
  flatVolunteer.forEach((r, n) => str(r.from) && !str(r.to) && ended.push(`volunteer:${n}`));
  const flatEducation = named(resume.education, "school");
  flatEducation.forEach((r, n) => str(r.from) && !str(r.to) && ended.push(`education:${n}`));
  const extras = clean({
    version: 1,
    mode: resume.mode,
    theme: resume.theme,
    sections: resume.sections,
    letter: resume.letter,
    custom: resume.custom,
    ended,
    notes: clean({ education: flatEducation.some((e) => str(e.ach)) ? flatEducation.map((e) => str(e.ach)) : [] }),
    references: resume.references.some((r) => str(r.email) || str(r.phone)) ? resume.references.filter((r) => str(r.name)).map((r) => clean({ email: r.email, phone: r.phone })) : [],
  });
  return clean({
    $schema: "https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json",
    basics: clean({
      name: i.name,
      label: i.subtitle,
      email: i.email,
      phone: i.contact,
      url: link(i.portfolio),
      summary: i.userdesc,
      image: i.photourl,
      location: clean({ address: i.address }),
      profiles,
    }),
    // Each role is its own work item, with the company repeated.
    work: named(resume.experience, "postname").flatMap((e) =>
      [e, ...named(e.roles ?? [], "postname")].map((r) =>
        clean({ name: e.company, position: r.postname, startDate: isoDate(r.from), endDate: end(r.to), highlights: split(r.expdesc) })
      )
    ),
    volunteer: named(resume.volunteering, "role").map((e) =>
      clean({ organization: e.org, position: e.role, startDate: isoDate(e.from), endDate: end(e.to), highlights: split(e.desc) })
    ),
    education: named(resume.education, "school").map((e) =>
      clean({ institution: e.school, area: e.course, startDate: isoDate(e.from), endDate: end(e.to), courses: split(e.ach) })
    ),
    awards: resume.achievements.filter((a) => str(a)).map((title) => ({ title: str(title) })),
    certificates: named(resume.certificates, "name").map((c) => clean({ name: c.name, issuer: c.certified, url: link(c.link), date: isoDate(c.desc) })),
    skills: resume.skills.filter((s) => str(s)).map((name) => ({ name: str(name) })),
    languages: named(resume.languages, "name").map((l) => clean({ language: l.name, fluency: l.level })),
    interests: resume.interests.filter((s) => str(s)).map((name) => ({ name: str(name) })),
    references: named(resume.references, "name").map((r) => clean({ name: r.name, reference: r.relation })),
    projects: named(resume.projects, "name").map((p) =>
      clean({ name: p.name, url: link(p.link), description: p.desc, keywords: csv(p.tech) })
    ),
    meta: { shortlist: extras },
  });
}
