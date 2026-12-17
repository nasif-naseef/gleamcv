// From pieces of text with positions to lines in reading order. Pure: the PDF
// reader hands in what pdf.js found; nothing here touches the file.
//
// A line is { text, parts, page, col, x, x2, y, size, bullet, style, right, logical }:
//   parts    the pieces of one visual line that sit apart (a title, then its dates at the far side)
//   col      0 for one column; 0, 1, 2 across a page with a sidebar or two columns
//   right    the right edge of that column's text, so a wrapped line can be told from a short one
//   logical  true for Word lines, which are whole paragraphs (nothing wraps)

import { isDateOnly } from "./dates.js";
import { headingKind } from "./headings.js";

// Pictures drawn as letters beside contact details (an envelope, a telephone, a house, a pin).
const ICONS = /[\u2709\u260E\u260F\u2706\u2302\u26B2\u2315\u{1F300}-\u{1FAFF}\uFE0F]/gu;
export const withoutIcons = (text) => text.replace(ICONS, " | ").replace(/^\s*\|\s*/, "").replace(/(?:\s*\|\s*)+$/, "").replace(/(?:\s*\|\s*){2,}/g, " | ");

export const BULLET = /^[\s]*[•●○◦▪■□▫‣⁃∙·▶►➢➤✓✔★*–—-][\s]+/u;
const BULLET_ALONE = /^[•●○◦▪■□▫‣⁃∙·▶►➢➤✓✔★*–—-]$/u;
const PAGE_NUMBER = /^(?:(?:page|seite|página|pagina|sida)\s+)?\d{1,2}(?:\s*(?:\/|of|von|de|di|sur)\s*\d{1,2})?$|^[-–—]\s*\d{1,2}\s*[-–—]$/i;

const median = (list) => {
  const sorted = [...list].sort((a, b) => a - b);
  return sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0;
};

// Items that share a baseline, left to right. `items`: { str, x, y, w, h }, y measured down the page.
export function toRows(items) {
  const sorted = [...items].sort((a, b) => a.y - b.y || a.x - b.x);
  const rows = [];
  for (const item of sorted) {
    const row = rows.at(-1);
    if (row && Math.abs(item.y - row.y) <= 0.45 * Math.min(item.h || 8, row.h)) {
      row.items.push(item);
      row.h = Math.max(row.h, item.h);
    } else rows.push({ y: item.y, h: item.h || 8, items: [item], id: rows.length });
  }
  for (const row of rows) row.items.sort((a, b) => a.x - b.x);
  return rows;
}

// Pieces of a row that belong together: a gap wider than about a space and a
// half starts a new segment.
export function toSegments(rows) {
  const segments = [];
  for (const row of rows) {
    let cur = null;
    for (const item of row.items) {
      const size = item.h || 8;
      const gap = cur ? item.x - cur.x2 : 0;
      if (cur && gap <= Math.max(6, 1.25 * size)) {
        const needSpace = gap > 0.12 * size && !/\s$/.test(cur.text) && !/^\s/.test(item.str);
        cur.text += (needSpace ? " " : "") + item.str;
        cur.x2 = Math.max(cur.x2, item.x + item.w);
        cur.size = Math.max(cur.size, size);
        cur.chars += item.str.length;
      } else {
        cur = { row: row.id, y: row.y, x: item.x, x2: item.x + item.w, size, text: item.str, chars: item.str.length };
        segments.push(cur);
      }
    }
  }
  for (const s of segments) s.text = withoutIcons(s.text.replace(/\s+/g, " ")).trim();
  return segments.filter((s) => s.text);
}

// Looks for an empty vertical band (a gutter) with real text on both sides.
// Returns its centre x, or null.
function gutter(segments, from, to, minSide, relaxed = false) {
  const width = Math.ceil(to - from);
  if (width < 120) return null;
  const rows = new Map();
  for (const s of segments) {
    if (!rows.has(s.row)) rows.set(s.row, []);
    rows.get(s.row).push(s);
  }
  const total = rows.size;
  if (total < 2 * minSide) return null;
  const cover = new Int32Array(width + 1);
  for (const list of rows.values()) {
    const marked = new Uint8Array(width + 1);
    for (const s of list) for (let x = Math.max(0, Math.floor(s.x - from)); x <= Math.min(width, Math.ceil(s.x2 - from)); x++) marked[x] = 1;
    for (let x = 0; x <= width; x++) cover[x] += marked[x];
  }
  const size = median(segments.map((s) => s.size)) || 10;
  const allowed = Math.max(1, Math.floor(0.12 * total));
  let best = null;
  let x = Math.floor(width * 0.12);
  const stop = Math.ceil(width * 0.88);
  while (x <= stop) {
    if (cover[x] > allowed) {
      x++;
      continue;
    }
    const first = x;
    while (x <= stop && cover[x] <= allowed) x++;
    // Inside the loose band, the real gap is where the least text crosses: a long line that
    // runs a little into the gap must not pull the split into the text.
    let low = Infinity;
    for (let i = first; i < x; i++) low = Math.min(low, cover[i]);
    let run = null;
    for (let i = first; i < x; ) {
      if (cover[i] !== low) {
        i++;
        continue;
      }
      const at = i;
      while (i < x && cover[i] === low) i++;
      if (!run || i - at > run.width) run = { start: at, width: i - at };
    }
    const bandWidth = run.width;
    if (bandWidth >= Math.max(12, 1.2 * size)) {
      const a = from + run.start;
      const b = from + run.start + run.width;
      const left = new Set(segments.filter((s) => s.x2 <= a + 1).map((s) => s.row)).size;
      const right = new Set(segments.filter((s) => s.x >= b - 1).map((s) => s.row)).size;
      if (left >= minSide && right >= minSide && (!best || bandWidth > best.width)) {
        // With few rows on the short side, only real text counts as a column: not a run of
        // right-aligned dates or places.
        const small = left < right ? segments.filter((s) => s.x2 <= a + 1) : segments.filter((s) => s.x >= b - 1);
        const text = small.filter((s) => !isDateOnly(s.text));
        const lengths = text.map((s) => s.text.length).sort((p, q) => p - q);
        const ok = !relaxed || (Math.min(left, right) >= 4 && text.length >= 0.7 * small.length && (lengths[Math.floor(lengths.length / 2)] ?? 0) >= 15 && Math.min(left, right) >= 0.3 * Math.max(left, right));
        if (ok) best = { width: bandWidth, at: (a + b) / 2 };
      }
    }
  }
  return best ? best.at : null;
}

// Split points (x) across the page: none for one column, one for two, two for three.
export function columnSplits(segments, from, to, depth = 0) {
  const rowsCount = new Set(segments.map((s) => s.row)).size;
  let at = gutter(segments, from, to, Math.max(8, Math.ceil(0.2 * rowsCount)));
  if (at === null && depth === 0) at = gutter(segments, from, to, 4, true);
  if (at === null || depth >= 2) return [];
  const left = segments.filter((s) => s.x2 <= at);
  const right = segments.filter((s) => s.x >= at);
  return [...columnSplits(left, from, at, depth + 1), at, ...columnSplits(right, at, to, depth + 1)];
}

const columnOf = (splits, s) => splits.filter((at) => s.x >= at - 1).length;
const spans = (splits, s) => splits.some((at) => s.x < at - 1 && s.x2 > at + 1);

// Words that are really a bullet mark or a page number are formatting, not content.
function toLine(segs, page, col, right) {
  let parts = segs.map((s) => s.text);
  let bullet = false;
  if (parts.length > 1 && BULLET_ALONE.test(parts[0])) {
    parts = parts.slice(1);
    bullet = true;
  } else if (BULLET.test(parts[0]) && parts[0].replace(BULLET, "").length > 0) {
    parts[0] = parts[0].replace(BULLET, "");
    bullet = true;
  }
  return {
    text: parts.join(" "),
    parts,
    page,
    col,
    x: segs[0].x,
    x2: segs.at(-1).x2,
    y: segs[0].y,
    size: Math.max(...segs.map((s) => s.size)),
    bullet,
    style: null,
    right,
    logical: false,
  };
}

// A narrow column that holds only dates and headings is not a sidebar: it is the date column of
// a CV (dates left, work right). Those rows stay whole, so each date lands next to its job.
function isDateColumn(segments, splits) {
  const column = (s) => splits.filter((at) => s.x >= at - 1).length;
  for (let c = 0; c <= splits.length; c++) {
    const own = segments.filter((s) => column(s) === c && !spans(splits, s));
    const dates = own.filter((s) => isDateOnly(s.text));
    const marks = own.filter((s) => isDateOnly(s.text) || headingKind(s.text));
    if (dates.length >= 2 && marks.length >= 0.75 * own.length) return true;
  }
  return false;
}

// One page of items to lines. `width` is the page's width in points.
export function pageLines(items, width, page = 1) {
  const clean = items.map((i) => ({ ...i, str: i.str.replace(/\s+/g, " ").trim() })).filter((i) => i.str);
  if (!clean.length) return [];
  const rows = toRows(clean);
  const segments = toSegments(rows);
  let splits = columnSplits(segments, 0, width);
  if (splits.length && isDateColumn(segments, splits)) splits = [];
  const lines = [];
  // Bands are stretches between rows that cross a gutter (a name across the top).
  let band = [];
  const flush = () => {
    const columns = new Map();
    for (const s of band) {
      const c = columnOf(splits, s);
      if (!columns.has(c)) columns.set(c, new Map());
      const byRow = columns.get(c);
      if (!byRow.has(s.row)) byRow.set(s.row, []);
      byRow.get(s.row).push(s);
    }
    for (const c of [...columns.keys()].sort((a, b) => a - b)) {
      const byRow = columns.get(c);
      const rowsHere = [...byRow.values()].sort((a, b) => a[0].y - b[0].y);
      const right = Math.max(...rowsHere.flatMap((r) => r.map((s) => s.x2)));
      for (const segs of rowsHere) lines.push(toLine(segs, page, c, right));
    }
    band = [];
  };
  const rowsInOrder = new Map();
  for (const s of segments) {
    if (!rowsInOrder.has(s.row)) rowsInOrder.set(s.row, []);
    rowsInOrder.get(s.row).push(s);
  }
  for (const segs of [...rowsInOrder.values()].sort((a, b) => a[0].y - b[0].y)) {
    if (splits.length && segs.some((s) => spans(splits, s))) {
      flush();
      const right = Math.max(...segs.map((s) => s.x2));
      lines.push(toLine(segs, page, 0, right));
    } else band.push(...segs);
  }
  flush();
  return lines.filter((l) => !PAGE_NUMBER.test(l.text) && l.text.trim());
}

// Pages to one list of lines. Each line also gets `gap` (space above it in
// units of its own size) so entries can be told apart by white space.
export function pdfLines(pages) {
  const lines = pages.flatMap((p, i) => pageLines(p.items, p.width, i + 1));
  for (let i = 0; i < lines.length; i++) {
    const prev = lines[i - 1];
    lines[i].gap = prev && prev.page === lines[i].page && prev.col === lines[i].col ? (lines[i].y - prev.y) / (lines[i].size || 10) : 3;
  }
  return lines;
}
