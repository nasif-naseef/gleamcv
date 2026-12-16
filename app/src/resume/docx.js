// The resume as a Word document: one column, real heading styles and real
// bullet lists, in the theme's font and primary colour. The `docx` package is
// passed in rather than imported, so the app can load it only when someone
// saves a Word file (it stays out of the main bundle) and the engine can use
// its own copy. Content comes from resumeDocument, the same as the plain text.
import { DEFAULT_FONT, safeUrl } from "./model";
import { inlineRuns, resumeDocument } from "./plaintext";
import { direction } from "./i18n";

// Word language tags for the page languages that need one set.
const WORD_LANG = { ar: "ar-SA", he: "he-IL", fa: "fa-IR" };

// The font Word should ask for: the variable web fonts are installed under
// their family name without "Variable".
const wordFont = (value) => String(value || DEFAULT_FONT).replace(/\s+Variable$/, "").trim();

// "#34678c" or "rgb(52, 103, 140)" as Word's "34678C"; anything else, none.
export function hexColor(value) {
  const v = String(value ?? "").trim();
  const hex = v.match(/^#([\da-f]{3}|[\da-f]{6})$/i);
  if (hex) return (hex[1].length === 3 ? [...hex[1]].map((c) => c + c).join("") : hex[1]).toUpperCase();
  const rgb = v.match(/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/i);
  if (rgb) return rgb.slice(1, 4).map((n) => Math.min(255, Number(n)).toString(16).padStart(2, "0")).join("").toUpperCase();
  return undefined;
}

// Page sizes in twentieths of a point.
const PAPER = { a4: { width: 11906, height: 16838 }, letter: { width: 12240, height: 15840 } };
const BULLETS = "resume-bullets";

export function buildDocx(resume, docx) {
  const { AlignmentType, Document, ExternalHyperlink, HeadingLevel, LevelFormat } = docx;
  // Right-to-left pages: every paragraph runs right to left and every run is marked, so Word lays them out like the PDF.
  const rtl = direction(resume.theme.language) === "rtl";
  const Paragraph = rtl ? class extends docx.Paragraph { constructor(o) { super({ ...o, bidirectional: true }); } } : docx.Paragraph;
  const TextRun = rtl ? class extends docx.TextRun { constructor(o) { super({ ...(typeof o === "string" ? { text: o } : o), rightToLeft: true }); } } : docx.TextRun;
  const lang = WORD_LANG[resume.theme.language];
  const doc = resumeDocument(resume);
  const color = hexColor(resume.theme.primary);
  const font = wordFont(resume.theme.fontFamily);
  const paper = PAPER[String(resume.theme.paper ?? "").toLowerCase()] ?? PAPER.a4;

  const runs = (text, extra = {}) =>
    inlineRuns(text).map((r) =>
      r.link
        ? new ExternalHyperlink({ link: r.link, children: [new TextRun({ text: r.text, style: "Hyperlink" })] })
        : new TextRun({ text: r.text, bold: r.bold || extra.bold, italics: r.italic || extra.italics })
    );
  const para = (children, options = {}) => new Paragraph({ children, ...options });
  const bullet = (text) => para(runs(text), { numbering: { reference: BULLETS, level: 0 } });

  const body = [];
  if (doc.name) body.push(para([new TextRun(doc.name)], { heading: HeadingLevel.TITLE }));
  if (doc.subtitle) body.push(para([new TextRun(doc.subtitle)], { heading: HeadingLevel.SUBTITLE }));
  if (doc.contacts.length) body.push(para([new TextRun(doc.contacts.join("  |  "))]));
  if (doc.summary) body.push(para(runs(doc.summary)));

  for (const s of doc.sections) {
    body.push(para([new TextRun(s.heading)], { heading: HeadingLevel.HEADING_1 }));
    if (s.kind === "tags") body.push(para([new TextRun(s.tags.join(", "))]));
    else if (s.kind === "list") body.push(...s.items.map(bullet));
    else if (s.kind === "languages") body.push(...s.entries.map((e) => para([new TextRun({ text: e.title, bold: true }), ...(e.org ? [new TextRun(`: ${e.org}`)] : [])])));
    else
      for (const e of s.entries) {
        const head = [new TextRun(e.title)];
        if (e.org && s.kind !== "references") head.push(new TextRun({ text: `, ${e.org}`, bold: false }));
        if (e.link && safeUrl(e.link)) head.push(new TextRun({ text: "  " }), new ExternalHyperlink({ link: safeUrl(e.link), children: [new TextRun({ text: e.link, style: "Hyperlink", bold: false })] }));
        if (e.dates) head.push(new TextRun({ text: `  |  ${e.dates}`, bold: false }));
        body.push(para(head, { heading: HeadingLevel.HEADING_2 }));
        if (s.kind === "references" && e.org) body.push(para([new TextRun(e.org)]));
        if (e.meta) body.push(para([new TextRun({ text: e.meta, italics: true })]));
        if (e.desc) body.push(para(runs(e.desc)));
        body.push(...e.bullets.map(bullet));
      }
  }

  const heading = (size, extra = {}) => ({ run: { font, size, bold: true, color, ...extra }, paragraph: { spacing: { before: 200, after: 80 } } });
  return new Document({
    creator: "Shortlist",
    title: doc.name || "Resume",
    styles: {
      default: {
        document: { run: { font, size: 21, ...(lang ? { language: { value: lang, bidirectional: lang } } : {}) }, paragraph: { spacing: { after: 60 } } },
        title: heading(40, { color }),
        heading1: { ...heading(26), paragraph: { spacing: { before: 280, after: 100 }, border: color ? { bottom: { color, space: 2, style: "single", size: 6 } } : undefined } },
        heading2: heading(22, { color: undefined }),
      },
      paragraphStyles: [{ id: "Subtitle", name: "Subtitle", basedOn: "Normal", next: "Normal", run: { font, size: 24, color: "555555" } }],
    },
    numbering: {
      config: [
        {
          reference: BULLETS,
          levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 360, hanging: 240 } } } }],
        },
      ],
    },
    sections: [{ properties: { page: { size: paper, margin: { top: 1000, bottom: 1000, left: 1000, right: 1000 } } }, children: body }],
  });
}

// The Word file's bytes: a Blob in the browser, a Buffer in Node.
export function docxBlob(resume, docx) {
  return docx.Packer.toBlob(buildDocx(resume, docx));
}
export function docxBuffer(resume, docx) {
  return docx.Packer.toBuffer(buildDocx(resume, docx));
}
