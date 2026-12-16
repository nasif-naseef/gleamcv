// The resume as a plain document: header, contacts and sections in print
// order, with the page language's headings. Pure data, no React and no DOM, so
// the web app (Copy as plain text, Save as Word) and the engine (export
// --format text|docx) share it. It follows the printed page (ResumePreview):
// hidden sections stay out, a custom order or the mode's order decides the
// sequence, and earlier roles at a company print as their own entries.
import { getMode } from "./modes";
import { isCustom, normalizeUrl, safeUrl, visibleSections } from "./model";
import { strings } from "./i18n";
import { TOKEN } from "./inlineText";

// One line of the editor's inline syntax as plain text: emphasis markers go,
// and a link keeps its address in view, since a pasted or parsed copy can't click.
export function inlineText(text) {
  return String(text ?? "").replace(TOKEN, (whole, bold, italic, label, url) => {
    if (bold ?? italic) return bold ?? italic;
    if (label === undefined) return whole;
    const pretty = (v) => v.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
    return pretty(label) === pretty(url) ? url : `${label} (${url})`;
  });
}

// The same syntax as runs, for formats that keep emphasis (Word):
// [{text, bold?, italic?, link?}].
export function inlineRuns(text) {
  const s = String(text ?? "");
  const runs = [];
  let last = 0;
  for (const m of s.matchAll(new RegExp(TOKEN.source, "g"))) {
    if (m.index > last) runs.push({ text: s.slice(last, m.index) });
    const [, bold, italic, label, url] = m;
    if (bold !== undefined) runs.push({ text: bold, bold: true });
    else if (italic !== undefined) runs.push({ text: italic, italic: true });
    else if (safeUrl(url)) runs.push({ text: inlineText(m[0]), link: safeUrl(url) });
    else runs.push({ text: m[0] }); // an unsafe address stays plain text, as on the printed page
    last = m.index + m[0].length;
  }
  if (last < s.length) runs.push({ text: s.slice(last) });
  return runs;
}

const bulletLines = (desc) =>
  String(desc ?? "").split("\n").map((l) => l.replace(/^\s*(?:[-•]\s*|\*\s+)/, "").trim()).filter(Boolean);
const filled = (list, key) => (list ?? []).filter((item) => item[key]);
const dates = (from, to, t) => [from, to ? t.end(to) : ""].filter(Boolean).join(" – ");
const CONTACT_KEYS = ["email", "contact", "address", "github", "linkedin", "portfolio"];
const LINK_KEYS = new Set(["github", "linkedin", "portfolio"]);

// An entry: {title, org, dates, link, meta, bullets: [], desc}.
const entry = (fields) => ({ org: "", dates: "", link: "", meta: "", bullets: [], desc: "", ...fields });

function section(resume, id, t) {
  if (isCustom(id)) {
    const custom = resume.custom.find((c) => c.id === id);
    const entries = filled(custom?.entries, "title").map((e) =>
      entry({ title: e.title, org: e.subtitle, dates: dates(e.from, e.to, t), bullets: bulletLines(e.desc) })
    );
    return { heading: custom?.title.trim() || t.other, kind: "entries", entries };
  }
  const r = resume;
  switch (id) {
    case "skills":
    case "interests":
      return { heading: t[id], kind: "tags", tags: r[id] };
    case "achievements":
      return { heading: t[id], kind: "list", items: r[id] };
    case "languages":
      return { heading: t[id], kind: "languages", entries: filled(r.languages, "name").map((l) => entry({ title: l.name, org: l.level ? t.level(l.level) : "" })) };
    case "references":
      return {
        heading: t[id],
        kind: "references",
        entries: filled(r.references, "name").map((e) => entry({ title: e.name, org: e.relation, meta: [e.email, e.phone].filter(Boolean).join(" | ") })),
      };
    case "experience":
      return {
        heading: t[id],
        kind: "entries",
        entries: filled(r.experience, "postname").flatMap((e) => [
          entry({ title: e.postname, org: e.company, dates: dates(e.from, e.to, t), bullets: bulletLines(e.expdesc) }),
          ...filled(e.roles, "postname").map((role) =>
            entry({ title: role.postname, org: e.company, dates: dates(role.from, role.to, t), bullets: bulletLines(role.expdesc) })
          ),
        ]),
      };
    case "education":
      return { heading: t[id], kind: "entries", entries: filled(r.education, "school").map((e) => entry({ title: e.school, org: e.course, dates: dates(e.from, e.to, t), bullets: bulletLines(e.ach) })) };
    case "volunteering":
      return { heading: t[id], kind: "entries", entries: filled(r.volunteering, "role").map((e) => entry({ title: e.role, org: e.org, dates: dates(e.from, e.to, t), bullets: bulletLines(e.desc) })) };
    case "projects":
    case "certificates": {
      const label = id === "projects" ? t.builtWith : t.issuedBy;
      const key = id === "projects" ? "tech" : "certified";
      return {
        heading: t[id],
        kind: "entries",
        entries: filled(r[id], "name").map((e) =>
          entry({ title: e.name, link: e.link.trim() ? normalizeUrl(e.link) : "", meta: e[key] ? `${label} ${e[key]}` : "", desc: e.desc.trim() })
        ),
      };
    }
    default:
      return null;
  }
}

const isEmpty = (s) => !s || (s.kind === "tags" ? !s.tags.length : s.kind === "list" ? !s.items.length : !s.entries.length);

// The whole resume as {name, subtitle, summary, contacts: [], sections: [...]}.
export function resumeDocument(resume) {
  const { info } = resume;
  const t = strings(resume.theme.language);
  const mode = getMode(resume.mode);
  const lead = mode.id === "developer" ? "github" : null;
  const contacts = CONTACT_KEYS.filter((k) => info[k]?.trim())
    .sort((a, b) => (b === lead) - (a === lead))
    .map((k) => (LINK_KEYS.has(k) ? normalizeUrl(info[k]) : info[k].trim()));
  const sections = visibleSections(resume, mode)
    .map((id) => ({ id, ...section(resume, id, t) }))
    .filter((s) => !isEmpty(s));
  return { name: info.name.trim(), subtitle: info.subtitle.trim(), summary: info.userdesc.trim(), contacts, sections };
}

// Plain text for pasting into an application form or an ATS: capitalised
// headings, one entry per block, bullets as "•", links as visible addresses.
export function toPlainText(resume) {
  const doc = resumeDocument(resume);
  const blocks = [];
  const head = [doc.name, doc.subtitle].filter(Boolean);
  if (head.length) blocks.push(head.join("\n"));
  if (doc.summary) blocks.push(inlineText(doc.summary));
  if (doc.contacts.length) blocks.push(doc.contacts.join(" | "));
  for (const s of doc.sections) {
    blocks.push(s.heading.toLocaleUpperCase());
    if (s.kind === "tags") blocks.push(s.tags.join(", "));
    else if (s.kind === "list") blocks.push(s.items.map((i) => `• ${inlineText(i)}`).join("\n"));
    else if (s.kind === "languages") blocks.push(s.entries.map((e) => (e.org ? `${e.title}: ${e.org}` : e.title)).join("\n"));
    else
      for (const e of s.entries) {
        const title = [e.title, e.org && s.kind !== "references" ? e.org : ""].filter(Boolean).join(", ");
        const lines = [[title + (e.link ? ` (${e.link})` : ""), e.dates].filter(Boolean).join(" | ")];
        if (s.kind === "references" && e.org) lines.push(e.org);
        if (e.meta) lines.push(e.meta);
        if (e.desc) lines.push(inlineText(e.desc));
        lines.push(...e.bullets.map((b) => `• ${inlineText(b)}`));
        blocks.push(lines.join("\n"));
      }
  }
  return blocks.length ? `${blocks.join("\n\n")}\n` : "";
}
