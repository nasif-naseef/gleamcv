import { LIMITS } from "./limits.js";
import { problems } from "./errors.js";
import { openZip, isZip } from "./zip.js";
import { BULLET } from "./layout.js";
import { headingKind } from "./headings.js";

// A Word file is a zip whose main part is word/document.xml. We read the
// paragraphs, tables and text boxes from that XML with the browser's own XML
// reader and nothing else. Macros, embedded objects and external links in the
// file are never touched.
const SAFE_LINK = /^(?:https?:\/\/|mailto:)/i;

const kids = (el, name) => [...el.children].filter((c) => c.localName === name);
const kid = (el, name) => kids(el, name)[0] ?? null;
const attr = (el, name) => el?.getAttribute(`w:${name}`) ?? el?.getAttribute(name) ?? null;

function parseXml(text) {
  // A document type could define entities that unfold into gigabytes; Word never writes one.
  if (/<!DOCTYPE|<!ENTITY/i.test(text)) throw problems.damaged("Word file");
  // The XML reader is not interruptible: a file nested thousands deep is refused before it is handed over.
  let depth = 0;
  for (const tag of text.matchAll(/<(\/?)[^\s>/!?][^>]*?(\/?)>/g)) {
    if (tag[2]) continue;
    depth += tag[1] ? -1 : 1;
    if (depth > 120) throw problems.tooComplex();
  }
  const doc = new DOMParser().parseFromString(text, "application/xml");
  if (doc.getElementsByTagName("parsererror").length) throw problems.damaged("Word file");
  return doc;
}

// style id -> { name, size, bold } from word/styles.xml
function readStyles(xml) {
  const styles = new Map();
  if (!xml) return styles;
  for (const s of xml.getElementsByTagName("w:style")) {
    const id = attr(s, "styleId");
    const name = attr(kid(s, "name"), "val") ?? id;
    const rPr = kid(s, "rPr");
    const sz = rPr ? Number(attr(kid(rPr, "sz"), "val")) : 0;
    styles.set(id, { name: name ?? "", size: sz ? sz / 2 : 0, bold: Boolean(rPr && kid(rPr, "b") && attr(kid(rPr, "b"), "val") !== "0") });
  }
  return styles;
}

function readLinks(xml) {
  const links = new Map();
  if (!xml) return links;
  for (const r of xml.getElementsByTagName("Relationship")) {
    const target = r.getAttribute("Target") ?? "";
    if (r.getAttribute("TargetMode") === "External" && SAFE_LINK.test(target)) links.set(r.getAttribute("Id"), target);
  }
  return links;
}

export async function readDocx(bytes) {
  if (!isZip(bytes)) {
    // The older .doc format is not a zip: it starts with a fixed 8-byte mark.
    if (bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0) throw problems.oldWord();
    throw problems.damaged("Word file");
  }
  const zip = openZip(bytes);
  if (!zip.has("word/document.xml")) throw problems.wrongType();
  const [body, stylesText, relsText] = await Promise.all([
    zip.text("word/document.xml", LIMITS.xmlBytes),
    zip.text("word/styles.xml", LIMITS.xmlBytes),
    zip.text("word/_rels/document.xml.rels", LIMITS.xmlBytes),
  ]);
  const doc = parseXml(body);
  const styles = readStyles(stylesText ? parseXml(stylesText) : null);
  const links = readLinks(relsText ? parseXml(relsText) : null);
  const found = [];
  const urls = [];
  let nodes = 0;
  let column = 0; // which cell of a layout table (or text box) a line came from
  let boxCount = 0;

  // The text of one paragraph as an array of line-pieces (a line break starts
  // another line; a tab separates the parts of one line). Text boxes inside
  // it are returned apart so they read as their own blocks.
  function paragraph(p, depth) {
    const lines = [[""]];
    const boxes = [];
    let bold = true;
    let any = false;
    let size = 0;
    const put = (text) => {
      lines.at(-1)[lines.at(-1).length - 1] += text;
    };
    const walk = (el) => {
      if (++nodes > 400000) throw problems.tooComplex();
      for (const c of el.children) {
        const n = c.localName;
        if (n === "r") {
          const rPr = kid(c, "rPr");
          let text = "";
          for (const t of c.children) {
            if (t.localName === "t") text += t.textContent;
            else if (t.localName === "tab") text += "\t";
            else if (t.localName === "br" || t.localName === "cr") text += "\n";
            else if (t.localName === "noBreakHyphen") text += "-";
            else if (t.localName === "softHyphen") continue;
            else if (t.localName === "AlternateContent" || t.localName === "drawing" || t.localName === "pict") collectBoxes(t, boxes, depth);
          }
          if (text.trim()) {
            any = true;
            const b = rPr && kid(rPr, "b");
            if (!(b && attr(b, "val") !== "0")) bold = false;
            const sz = Number(attr(kid(rPr ?? c, "sz"), "val"));
            if (sz) size = Math.max(size, sz / 2);
          }
          for (const ch of text) {
            if (ch === "\t") lines.at(-1).push("");
            else if (ch === "\n") lines.push([""]);
            else put(ch);
          }
        } else if (n === "hyperlink") {
          const target = links.get(c.getAttribute("r:id"));
          if (target && urls.length < 100) urls.push(target);
          walk(c);
        } else if (n === "ins" || n === "smartTag" || n === "sdt" || n === "sdtContent" || n === "fldSimple") walk(c);
        else if (n === "AlternateContent") collectBoxes(c, boxes, depth);
      }
    };
    walk(p);
    // A soft line break that carries on in lower case is a wrapped sentence, not a new line.
    for (let i = lines.length - 1; i > 0; i--) {
      const prev = lines[i - 1].join("").trim();
      const next = lines[i][0]?.trim() ?? "";
      if (lines[i - 1].length === 1 && prev && /^\p{Ll}/u.test(next) && !/[.!?:;]$/.test(prev)) {
        lines[i - 1] = [`${prev} ${lines[i].join("\t")}`];
        lines.splice(i, 1);
      }
    }
    return { lines, boxes, bold: any && bold, size };
  }

  // Text boxes (sidebars in many templates): take the first version only, since
  // Word stores a second copy for old readers.
  function collectBoxes(el, boxes, depth) {
    const choice = [...el.getElementsByTagName("mc:Choice")][0] ?? null;
    const scope = el.localName === "AlternateContent" ? choice ?? el : el;
    for (const box of scope.getElementsByTagName("w:txbxContent")) boxes.push(box);
    void depth;
  }

  function emit(p, depth) {
    const pPr = kid(p, "pPr");
    const styleId = attr(pPr && kid(pPr, "pStyle"), "val");
    const style = styles.get(styleId) ?? { name: styleId ?? "", size: 0, bold: false };
    const numbered = Boolean(pPr && kid(pPr, "numPr"));
    const outline = pPr && kid(pPr, "outlineLvl");
    const indent = Number(attr(pPr && kid(pPr, "ind"), "left") ?? attr(pPr && kid(pPr, "ind"), "start") ?? 0) / 20;
    const { lines, boxes, bold, size } = paragraph(p, depth);
    const before = column;
    for (const box of boxes) {
      column = 1000 + ++boxCount;
      block(box, depth + 1);
    }
    column = before;
    const heading = /^(?:heading|überschrift|titre|título|titulo|kop|intestazione)\s*\d|^title$|^titel$|^titre$/i.test(style.name) || Boolean(outline);
    for (const pieces of lines) {
      const parts = pieces.map((t) => t.replace(/\s+/g, " ").trim()).filter(Boolean);
      if (!parts.length) continue;
      let bullet = numbered || /list ?bullet|listenabsatz|listparagraph|liste à puces|lista con viñetas|lijstalinea/i.test(style.name);
      if (!bullet && BULLET.test(parts[0]) && parts[0].replace(BULLET, "")) {
        parts[0] = parts[0].replace(BULLET, "");
        bullet = true;
      }
      if (/listparagraph|listenabsatz|lijstalinea/i.test(style.name) && !numbered) bullet = bullet && Boolean(parts[0]);
      found.push({
        text: parts.join(" "),
        parts,
        page: 1,
        col: column,
        x: indent,
        x2: 0,
        y: found.length * 14,
        size: size || style.size || 11,
        bullet,
        style: heading ? "heading" : null,
        bold: bold || style.bold,
        right: 0,
        logical: true,
        gap: 1,
      });
      if (found.length > LIMITS.lines) throw problems.tooComplex();
    }
  }

  function table(t, depth) {
    const rows = kids(t, "tr").map((tr) => kids(tr, "tc"));
    const widest = Math.max(0, ...rows.map((r) => r.length));
    const paragraphsIn = (cell) => kids(cell, "p").length + kids(cell, "tbl").length * 3;
    // A template with the heading in the left cell and its content in the right one: each row reads
    // across (heading, then content), so the headings stay above what they head.
    const labelOf = (r) => {
      const cell = r[0];
      const ps = cell ? kids(cell, "p") : [];
      return ps.length === 1 && !kids(cell, "tbl").length ? headingKind(paragraph(ps[0], depth).lines.flat().join(" ").replace(/\s+/g, " ").trim()) : null;
    };
    const labelled = rows.filter((r) => r.length >= 2 && labelOf(r)).length;
    if (labelled && (labelled >= 2 || labelled === rows.length)) {
      for (const r of rows) {
        const before = column;
        for (const c of r) block(c, depth + 1);
        column = before;
      }
      return;
    }
    // A page layout in a table (a sidebar next to the main text): a few rows of big cells.
    // Those read column by column. A table of short cells reads row by row.
    const layout = widest >= 2 && rows.length <= 3 && rows.some((r) => r.some((c) => paragraphsIn(c) >= 4));
    if (layout) {
      const before = column;
      for (let c = 0; c < widest; c++) {
        column = before + c + 1;
        for (const r of rows) if (r[c]) block(r[c], depth + 1);
      }
      column = before;
      return;
    }
    for (const r of rows) {
      const cells = r.map((c) => kids(c, "p").map((p) => paragraph(p, depth).lines.flat().join(" ").replace(/\s+/g, " ").trim()).filter(Boolean));
      if (r.every((c) => kids(c, "p").length <= 1 && !kids(c, "tbl").length)) {
        const parts = cells.flat();
        if (parts.length) {
          found.push({ text: parts.join(" "), parts, page: 1, col: column, x: 0, x2: 0, y: found.length * 14, size: 11, bullet: false, style: null, bold: false, right: 0, logical: true, gap: 1 });
        }
      } else for (const c of r) block(c, depth + 1);
    }
  }

  function block(container, depth) {
    if (depth > 4) throw problems.tooComplex();
    for (const el of container.children) {
      if (el.localName === "p") emit(el, depth);
      else if (el.localName === "tbl") table(el, depth);
      else if (el.localName === "sdt") {
        const content = kid(el, "sdtContent");
        if (content) block(content, depth);
      }
    }
  }

  const root = doc.getElementsByTagName("w:body")[0];
  if (!root) throw problems.damaged("Word file");
  block(root, 0);
  if (!found.length) throw problems.empty();
  return { kind: "docx", pages: 1, lines: found, links: urls };
}
