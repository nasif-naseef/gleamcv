import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { prepare } from "./content.js";

// Draws a resume the way real ones are laid out. Coordinates are in points
// from the top left. One drawing kit, many layouts.
class Kit {
  constructor(pdf, regular, bold, size = [595, 842]) {
    Object.assign(this, { pdf, regular, bold, size });
    this.pages = [];
    this.add();
  }
  add() {
    this.page = this.pdf.addPage(this.size);
    this.pages.push(this.page);
  }
  font(bold) { return bold ? this.bold : this.regular; }
  width(text, size, bold = false) { return this.font(bold).widthOfTextAtSize(text, size); }
  text(x, y, text, { size = 10, bold = false, gray = 0 } = {}) {
    if (!text) return;
    this.page.drawText(text, { x, y: this.size[1] - y - size * 0.8, size, font: this.font(bold), color: rgb(gray, gray, gray) });
  }
  right(xr, y, text, o = {}) { this.text(xr - this.width(text, o.size ?? 10, o.bold), y, text, o); }
  rect(x, y, w, h, gray) { this.page.drawRectangle({ x, y: this.size[1] - y - h, width: w, height: h, color: rgb(gray, gray, gray) }); }
  wrap(text, size, max, bold = false) {
    const out = [];
    let line = "";
    const words = text.split(" ").flatMap((w) => {
      // A word wider than the column breaks where it must, as a browser's print does.
      const parts = [];
      let rest = w;
      while (rest.length > 1 && this.width(rest, size, bold) > max) {
        let n = rest.length - 1;
        while (n > 1 && this.width(rest.slice(0, n), size, bold) > max) n--;
        parts.push(rest.slice(0, n));
        rest = rest.slice(n);
      }
      return [...parts.map((p) => `\u0000${p}`), rest];
    });
    for (const word of words) {
      if (word.startsWith("\u0000")) {
        if (line) out.push(line);
        out.push(word.slice(1));
        line = "";
        continue;
      }
      const next = line ? `${line} ${word}` : word;
      if (line && this.width(next, size, bold) > max) {
        out.push(line);
        line = word;
      } else line = next;
    }
    if (line) out.push(line);
    return out;
  }
}

async function kit(size) {
  const pdf = await PDFDocument.create();
  return new Kit(pdf, await pdf.embedFont(StandardFonts.Helvetica), await pdf.embedFont(StandardFonts.HelveticaBold), size);
}

const done = async (k) => ({ bytes: new Uint8Array(await k.pdf.save()), pages: k.pages.length });

// A column cursor that starts a new page when it runs out of room.
function flow(k, { x, width, top = 50, bottom = 790, size = 10, lead = 1.38, bullet = "•", hang: hangBy = 0, footer = false }) {
  const f = { y: top, x, width, top };
  f.need = (h) => {
    if (f.y + h > bottom) {
      k.add();
      f.y = top;
    }
  };
  f.line = (text, o = {}) => {
    const s = o.size ?? size;
    f.need(s * lead);
    k.text(o.x ?? f.x, f.y, text, { ...o, size: s });
    f.y += s * lead;
  };
  f.para = (text, o = {}) => {
    const s = o.size ?? size;
    for (const l of k.wrap(text, s, (o.width ?? f.width) - (o.indent ?? 0), o.bold)) f.line(l, { ...o, x: (o.x ?? f.x) + (o.indent ?? 0) });
  };
  f.bullet = (text, o = {}) => {
    const s = o.size ?? size;
    const lines = k.wrap(text, s, f.width - (bullet ? 14 : hangBy));
    f.need(s * lead * lines.length);
    const hang = bullet ? 14 : hangBy;
    if (bullet) k.text(f.x + 2, f.y, bullet, { size: s });
    for (const l of lines) f.line(l, { x: f.x + hang, size: s });
  };
  f.gap = (n) => { f.y += n; };
  return f;
}

// ---- layouts ----

// One column. options: order ("title" | "company" | "inline" | "stacked"), bullet, caps, center, size, contact ("line" | "lines")
export async function onecolumn(p, o = {}) {
  const c = prepare(p, o);
  const k = await kit();
  const size = o.size ?? 10;
  const f = flow(k, { x: 50, width: 495, size, bullet: o.bullet ?? "•", hang: o.hang ?? 0 });
  const heading = (t) => {
    f.gap(8);
    f.line(o.caps ? t.toUpperCase() : t, { bold: true, size: size + 2, gray: 0.15 });
    f.gap(2);
  };
  const place = (t, s, b) => (o.center ? (595 - k.width(t, s, b)) / 2 : 50);
  f.line(p.name, { size: 24, bold: true, x: place(p.name, 24, true) });
  f.line(p.title, { size: 12, gray: 0.3, x: place(p.title, 12) });
  const contact = [p.email, p.phone, p.location, p.linkedin, p.github, p.site].filter(Boolean);
  if (o.contact === "lines") for (const l of contact) f.line(l, { gray: 0.25 });
  else {
    const joined = contact.join(o.contactSep ?? "  |  ");
    if (o.center || k.width(joined, size) > 495) for (const l of k.wrap(joined, size, 495)) f.line(l, { gray: 0.25, x: place(l, size) });
    else f.line(joined, { gray: 0.25 });
  }
  if (!o.noSummary) {
    heading(c.h.summary);
    f.para(p.summary);
  }
  heading(c.h.experience);
  for (const j of c.jobs) {
    f.gap(4);
    f.need(size * 4);
    const top = f.y;
    if (o.order === "company") {
      f.line(j.company, { bold: true });
      k.right(545, top, j.range, { size });
      f.line(j.title, { gray: 0.25 });
    } else if (o.order === "inline") {
      f.line(`${j.title}, ${j.company}`, { bold: true });
      k.right(545, top, j.range, { size });
    } else if (o.order === "stacked") {
      f.line(j.title, { bold: true });
      f.line(j.company, { gray: 0.25 });
      f.line(j.range, { size: size - 1, gray: 0.4 });
    } else {
      f.line(j.title, { bold: true });
      k.right(545, top, j.range, { size });
      f.line(j.company, { gray: 0.25 });
    }
    for (const b of j.bullets) f.bullet(b);
  }
  heading(c.h.education);
  for (const e of c.education) {
    const top = f.y;
    f.line(e.school, { bold: true });
    k.right(545, top, e.range, { size });
    f.line(e.course, { gray: 0.25 });
  }
  heading(c.h.skills);
  f.para(p.skills.join(o.skillSep ?? ", "));
  if (!o.noLanguages) {
    heading(c.h.languages);
    f.para(p.languages.map(([a, b]) => `${a} (${b})`).join(", "));
  }
  if (o.footer) k.pages.forEach((pg, i) => pg.drawText(`Page ${i + 1} of ${k.pages.length}`, { x: 270, y: 20, size: 8, font: k.regular }));
  return { ...(await done(k)), truth: c.truth };
}

// A sidebar on the left (contact, skills, languages) and the main text on the right.
export async function sidebar(p, o = {}) {
  const c = prepare(p, o);
  const k = await kit();
  k.rect(0, 0, 190, 842, 0.93);
  const s = flow(k, { x: 28, width: 140, top: 60, size: 9.5 });
  const side = (t) => { s.gap(10); s.line(t.toUpperCase(), { bold: true, size: 10 }); s.gap(2); };
  side(c.h.contact);
  for (const l of [p.email, p.phone, p.location, p.linkedin, p.github, p.site].filter(Boolean)) s.para(l);
  side(c.h.skills);
  for (const sk of p.skills) s.line(sk);
  side(c.h.languages);
  for (const [a, b] of p.languages) s.line(`${a} (${b})`);
  const f = flow(k, { x: 220, width: 335, top: 50, size: 10 });
  k.page = k.pages[0];
  f.line(p.name, { size: 24, bold: true });
  f.line(p.title, { size: 12, gray: 0.3 });
  const head = (t) => { f.gap(10); f.line(t.toUpperCase(), { bold: true, size: 11 }); f.gap(2); };
  head(c.h.summary);
  f.para(p.summary);
  head(c.h.experience);
  for (const j of c.jobs) {
    f.gap(3);
    f.line(j.title, { bold: true });
    f.line(`${j.company}`, { gray: 0.25 });
    f.line(j.range, { size: 9, gray: 0.4 });
    for (const b of j.bullets) f.bullet(b);
  }
  head(c.h.education);
  for (const e of c.education) {
    f.line(e.school, { bold: true });
    f.line(e.course, { gray: 0.25 });
    f.line(e.range, { size: 9, gray: 0.4 });
  }
  return { ...(await done(k)), truth: c.truth };
}

// Two equal columns under a header across the top.
export async function twocolumn(p, o = {}) {
  const c = prepare(p, o);
  const k = await kit();
  const top = flow(k, { x: 40, width: 515, top: 40, size: 10 });
  top.line(p.name, { size: 24, bold: true });
  top.line(`${p.title}   ${[p.email, p.phone, p.location].join("   ")}`, { gray: 0.3 });
  const left = flow(k, { x: 40, width: 250, top: 110 });
  const right = flow(k, { x: 315, width: 240, top: 110 });
  const head = (f, t) => { f.gap(8); f.line(t.toUpperCase(), { bold: true, size: 11 }); f.gap(2); };
  head(left, c.h.summary);
  left.para(p.summary);
  head(left, c.h.experience);
  for (const j of c.jobs) {
    left.gap(3);
    left.line(j.title, { bold: true });
    left.line(j.company, { gray: 0.25 });
    left.line(j.range, { size: 9, gray: 0.4 });
    for (const b of j.bullets) left.bullet(b);
  }
  head(right, c.h.skills);
  for (const sk of p.skills) right.line(sk);
  head(right, c.h.education);
  for (const e of c.education) {
    right.line(e.school, { bold: true });
    right.line(e.course, { gray: 0.25 });
    right.line(e.range, { size: 9, gray: 0.4 });
  }
  head(right, c.h.languages);
  for (const [a, b] of p.languages) right.line(`${a} (${b})`);
  return { ...(await done(k)), truth: c.truth };
}

// Two equal columns that flow: the experience starts in the left one and runs on at the top of the
// right one, the way a browser prints CSS columns. Bullets are shapes, so no mark is in the text.
export async function flowing(p, o = {}) {
  const c = prepare(p, o);
  const k = await kit();
  const top = flow(k, { x: 40, width: 515, top: 40, size: 10 });
  top.line(p.name, { size: 24, bold: true });
  top.line(p.title, { size: 12, gray: 0.3 });
  top.line([p.email, p.phone, p.location].join("  ·  "), { gray: 0.3 });
  const left = flow(k, { x: 40, width: 250, top: 100, bullet: "", hang: 12 });
  const right = flow(k, { x: 315, width: 240, top: 100, bullet: "", hang: 12 });
  let cur = left;
  const room = (n) => {
    if (cur === left && left.y + n > o.cut) cur = right;
  };
  const head = (t) => { room(30); cur.gap(8); cur.line(t.toUpperCase(), { bold: true, size: 11 }); cur.gap(2); };
  head(c.h.experience);
  for (const j of c.jobs) {
    room(36);
    cur.gap(3);
    cur.line(j.title, { bold: true });
    cur.line(j.company, { gray: 0.25 });
    cur.line(j.range, { size: 9, gray: 0.4 });
    for (const b of j.bullets) { room(28); cur.bullet(b); }
  }
  head(c.h.education);
  for (const e of c.education) { cur.line(e.school, { bold: true }); cur.line(e.course, { gray: 0.25 }); cur.line(e.range, { size: 9, gray: 0.4 }); }
  head(c.h.skills);
  cur.para(p.skills.join(", "));
  return { ...(await done(k)), truth: c.truth };
}

// Dates in a narrow column on the left, the work on the right (common in German CVs).
export async function datecolumn(p, o = {}) {
  const c = prepare(p, o);
  const k = await kit();
  const f = flow(k, { x: 150, width: 395, top: 50 });
  k.text(50, 50, p.name, { size: 24, bold: true });
  f.y = 84;
  f.line(p.title, { gray: 0.3, x: 50, size: 12 });
  f.line(`${p.email}  |  ${p.phone}  |  ${p.location}`, { gray: 0.25, x: 50 });
  const head = (t) => { f.gap(12); f.line(t, { bold: true, size: 12, x: 50 }); f.gap(2); };
  head(c.h.summary);
  f.para(p.summary, { x: 150 });
  head(c.h.experience);
  for (const j of c.jobs) {
    f.gap(4);
    f.need(50);
    k.text(50, f.y, j.range.replace(" bis ", " - "), { size: 9.5 });
    f.line(`${j.title}, ${j.company}`, { bold: true });
    for (const b of j.bullets) f.bullet(b);
  }
  head(c.h.education);
  for (const e of c.education) {
    k.text(50, f.y, e.range, { size: 9.5 });
    f.line(e.school, { bold: true });
    f.line(e.course);
  }
  head(c.h.skills);
  f.para(p.skills.join(", "), { x: 150 });
  return { ...(await done(k)), truth: c.truth };
}

// Position, company and dates as table columns, with a rule under the header.
export async function table(p, o = {}) {
  const c = prepare(p, o);
  const k = await kit();
  const f = flow(k, { x: 50, width: 495, top: 50 });
  f.line(p.name, { size: 24, bold: true });
  f.line(`${p.title}  -  ${p.email}  -  ${p.phone}  -  ${p.location}`, { gray: 0.25 });
  f.gap(10);
  f.line(c.h.experience.toUpperCase(), { bold: true, size: 11 });
  f.gap(2);
  const labels = o.labels ?? ["Position", "Company", "Period"];
  labels.forEach((t, i) => k.text([50, 230, 410][i], f.y, t, { bold: true, size: 9, gray: 0.35 }));
  f.gap(14);
  for (const j of c.jobs) {
    f.need(60);
    k.text(50, f.y, j.title, { bold: true });
    k.text(230, f.y, j.company);
    k.text(410, f.y, j.range, { size: 9.5 });
    f.gap(15);
    for (const b of j.bullets) f.bullet(b);
    f.gap(4);
  }
  f.gap(6);
  f.line(c.h.education.toUpperCase(), { bold: true, size: 11 });
  f.gap(2);
  for (const e of c.education) {
    k.text(50, f.y, e.course, { bold: true });
    k.text(230, f.y, e.school);
    k.text(410, f.y, e.range, { size: 9.5 });
    f.gap(15);
  }
  f.gap(6);
  f.line(c.h.skills.toUpperCase(), { bold: true, size: 11 });
  f.para(p.skills.join("  ·  "));
  return { ...(await done(k)), truth: c.truth };
}

// LinkedIn's "Save to PDF": contact, top skills and languages on the left; name, headline and the
// profile on the right. Company first, then title, then "Month Year - Month Year (duration)".
export async function linkedinPdf(p, o = {}) {
  const c = prepare(p, { dates: "month y", lang: "en", sep: " - ", ...o });
  const k = await kit();
  const s = flow(k, { x: 30, width: 150, top: 60, size: 9.5 });
  const side = (t) => { s.gap(12); s.line(t, { size: 12, bold: true }); s.gap(2); };
  side("Contact");
  s.para(p.email);
  if (p.linkedin) s.para(`www.${p.linkedin} (LinkedIn)`);
  if (p.site) s.para(`${p.site} (Personal)`);
  side("Top Skills");
  for (const sk of p.skills.slice(0, 3)) s.line(sk);
  side("Languages");
  for (const [a, b] of p.languages) s.line(`${a} (${b})`);
  const f = flow(k, { x: 210, width: 345, top: 60, size: 10 });
  f.line(p.name, { size: 26, bold: true });
  f.gap(2);
  f.para(p.title, { size: 12, gray: 0.3 });
  f.line(p.location, { gray: 0.4 });
  const head = (t) => { f.gap(12); f.line(t, { bold: true, size: 14 }); f.gap(2); };
  head("Summary");
  f.para(p.summary);
  head("Experience");
  for (const j of c.jobs) {
    f.gap(4);
    f.need(70);
    f.line(j.company, { bold: true, size: 11 });
    f.line(j.title, { size: 10.5 });
    f.line(`${j.from} - ${j.to} (${o.duration ?? "3 years 2 months"})`, { size: 9.5, gray: 0.4 });
    for (const b of j.bullets) f.para(b);
  }
  head("Education");
  for (const e of c.education) {
    f.line(e.school, { bold: true, size: 11 });
    f.line(`${e.course} · (${e.from.replace(/^\w+ /, "")} - ${e.to.replace(/^\w+ /, "")})`, { size: 9.5, gray: 0.4 });
  }
  return { ...(await done(k)), truth: { ...c.truth, noPhone: true, skills: p.skills.slice(0, 3), jobs: c.truth.jobs.map((j) => ({ ...j, bullets: j.bullets })), education: c.truth.education.map((e) => ({ ...e, from: e.from.replace(/^\w+ /, ""), to: e.to.replace(/^\w+ /, "") })) } };
}

// A page with no text at all: only a drawing, like a scan.
export async function scan() {
  const k = await kit();
  k.rect(60, 60, 300, 20, 0.2);
  for (let i = 0; i < 20; i++) k.rect(60, 100 + i * 18, 400 - (i % 4) * 40, 8, 0.5);
  return done(k);
}
