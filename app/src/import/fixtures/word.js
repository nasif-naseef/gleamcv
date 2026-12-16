import { AlignmentType, Document, HeadingLevel, LevelFormat, Packer, Paragraph, Tab, TabStopType, Table, TableCell, TableRow, TextRun, WidthType } from "docx";
import { prepare } from "./content.js";

const NUMBERING = { config: [{ reference: "dots", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT }] }] };
const run = (text, o = {}) => new TextRun({ text, ...o });
const tabbed = (left, right, o = {}) =>
  new Paragraph({ tabStops: [{ type: TabStopType.RIGHT, position: 9500 }], children: [run(left, { bold: o.bold }), new TextRun({ children: [new Tab(), right] })] });
const pack = async (children, extra = {}) =>
  new Uint8Array(await Packer.toBuffer(new Document({ numbering: NUMBERING, sections: [{ children }], ...extra })));
const bullets = (list) => list.map((b) => new Paragraph({ text: b, numbering: { reference: "dots", level: 0 } }));
const cell = (children, width) => new TableCell({ children, width: { size: width, type: WidthType.DXA } });

// Word with real styles: Title, Heading 1, a list style, tab stops for the dates.
export async function styled(p, o = {}) {
  const c = prepare(p, o);
  const out = [
    new Paragraph({ text: p.name, heading: HeadingLevel.TITLE }),
    new Paragraph({ text: p.title }),
    new Paragraph({ text: [p.email, p.phone, p.location].join(" | ") }),
    new Paragraph({ text: c.h.summary, heading: HeadingLevel.HEADING_1 }),
    new Paragraph({ text: p.summary }),
    new Paragraph({ text: c.h.experience, heading: HeadingLevel.HEADING_1 }),
  ];
  for (const j of c.jobs) out.push(tabbed(`${j.title}, ${j.company}`, j.range, { bold: true }), ...bullets(j.bullets));
  out.push(new Paragraph({ text: c.h.education, heading: HeadingLevel.HEADING_1 }));
  for (const e of c.education) out.push(tabbed(e.school, e.range, { bold: true }), new Paragraph({ text: e.course }));
  out.push(new Paragraph({ text: c.h.skills, heading: HeadingLevel.HEADING_1 }), new Paragraph({ text: p.skills.join(", ") }));
  return { bytes: await pack(out), truth: c.truth };
}

// Word with nothing but Normal paragraphs: bold runs, typed bullets, a capital-letter heading.
export async function plain(p, o = {}) {
  const c = prepare(p, o);
  const para = (text, bold = false) => new Paragraph({ children: [run(text, { bold })] });
  const out = [para(p.name, true), para(p.title), para(`${p.email}   ${p.phone}   ${p.location}`), para(""), para(c.h.experience.toUpperCase(), true)];
  for (const j of c.jobs) {
    out.push(para(`${j.company}`, true), para(`${j.title} (${j.range})`));
    for (const b of j.bullets) out.push(para(`• ${b}`));
    out.push(para(""));
  }
  out.push(para(c.h.education.toUpperCase(), true));
  for (const e of c.education) out.push(para(e.school, true), para(`${e.course}, ${e.range}`));
  out.push(para(""), para(c.h.skills.toUpperCase(), true), para(p.skills.join(" | ")));
  const truth = { ...c.truth, title: p.title };
  return { bytes: await pack(out), truth };
}

// A Word template with each heading in the left cell of a table row and its content in the right one.
export async function labelTable(p, o = {}) {
  const c = prepare(p, o);
  const para = (text, bold = false) => new Paragraph({ children: [run(text, { bold })] });
  const row = (label, content) => new TableRow({ children: [cell([para(label, true)], 2000), cell(content, 7000)] });
  const jobs = c.jobs.flatMap((j) => [para(j.title, true), para(`${j.company} | ${j.range}`), ...bullets(j.bullets)]);
  const schools = c.education.flatMap((e) => [para(e.course), para(`${e.school} | ${e.range}`)]);
  const out = [
    para(p.name, true),
    para(p.title),
    para([p.email, p.phone, p.location].join(" | ")),
    new Table({ width: { size: 9000, type: WidthType.DXA }, rows: [row(c.h.experience, jobs), row(c.h.education, schools), row(c.h.skills, [para(p.skills.join(", "))])] }),
  ];
  return { bytes: await pack(out), truth: c.truth };
}

// A Word template that lays the page out as a table: a sidebar cell and a main cell.
export async function sidebarTable(p, o = {}) {
  const c = prepare(p, o);
  const side = [
    new Paragraph({ text: c.h.contact.toUpperCase(), heading: HeadingLevel.HEADING_2 }),
    ...[p.email, p.phone, p.location].map((t) => new Paragraph({ text: t })),
    new Paragraph({ text: c.h.skills.toUpperCase(), heading: HeadingLevel.HEADING_2 }),
    ...p.skills.map((t) => new Paragraph({ text: t })),
    new Paragraph({ text: c.h.languages.toUpperCase(), heading: HeadingLevel.HEADING_2 }),
    ...p.languages.map(([a, b]) => new Paragraph({ text: `${a} (${b})` })),
  ];
  const main = [
    new Paragraph({ text: p.name, heading: HeadingLevel.TITLE }),
    new Paragraph({ text: p.title }),
    new Paragraph({ text: c.h.summary.toUpperCase(), heading: HeadingLevel.HEADING_2 }),
    new Paragraph({ text: p.summary }),
    new Paragraph({ text: c.h.experience.toUpperCase(), heading: HeadingLevel.HEADING_2 }),
  ];
  for (const j of c.jobs) main.push(new Paragraph({ children: [run(j.title, { bold: true })] }), new Paragraph({ text: j.company }), new Paragraph({ text: j.range }), ...bullets(j.bullets));
  main.push(new Paragraph({ text: c.h.education.toUpperCase(), heading: HeadingLevel.HEADING_2 }));
  for (const e of c.education) main.push(new Paragraph({ children: [run(e.school, { bold: true })] }), new Paragraph({ text: e.course }), new Paragraph({ text: e.range }));
  const table = new Table({ rows: [new TableRow({ children: [cell(side, 3000), cell(main, 7000)] })], width: { size: 10000, type: WidthType.DXA } });
  return { bytes: await pack([table]), truth: c.truth };
}

// A table row per job: dates in the first cell, the work in the second.
export async function dateTable(p, o = {}) {
  const c = prepare(p, o);
  const row = (a, b) => new TableRow({ children: [cell(a, 2400), cell(b, 7600)] });
  const rows = [row([new Paragraph({ text: c.h.experience, heading: HeadingLevel.HEADING_1 })], [new Paragraph("")])];
  for (const j of c.jobs) rows.push(row([new Paragraph({ text: j.range })], [new Paragraph({ children: [run(`${j.title}, ${j.company}`, { bold: true })] }), ...bullets(j.bullets)]));
  rows.push(row([new Paragraph({ text: c.h.education, heading: HeadingLevel.HEADING_1 })], [new Paragraph("")]));
  for (const e of c.education) rows.push(row([new Paragraph({ text: e.range })], [new Paragraph({ children: [run(e.school, { bold: true })] }), new Paragraph({ text: e.course })]));
  const head = [new Paragraph({ text: p.name, heading: HeadingLevel.TITLE }), new Paragraph({ text: `${p.title}   ${p.email}   ${p.phone}   ${p.location}` })];
  const skills = [new Paragraph({ text: c.h.skills, heading: HeadingLevel.HEADING_1 }), new Paragraph({ text: p.skills.join(", ") })];
  return { bytes: await pack([...head, new Table({ rows, width: { size: 10000, type: WidthType.DXA } }), ...skills]), truth: c.truth };
}
