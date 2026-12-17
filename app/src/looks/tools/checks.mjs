// The print checks, as plain functions on what poppler read from a PDF, so each
// can be tested on its own (checks.test.js). A "page" is { n, width, height,
// words: [{ x0, y0, x1, y1, text }] } in points (pdf.mjs `words`); `leaves` are
// the page's headings, paragraphs and list items in markup order, from the
// harness; `raw` is pdftotext -raw, one string per page.

// A line may end at a hyphen ("Adeyemi-" then "Clarke"): joined back up.
const norm = (s) => String(s).replace(/[•​‎‏⁦-⁩]/g, "").replace(/\s+/g, " ").replace(/- /g, "-").trim().toLowerCase();
const firstWords = (s, n = 3) => norm(s).split(" ").slice(0, n).join(" ");

// Words that overlap. A word's box is its font box, taller than the letters,
// so lines set tight touch by design: boxes shrink by a quarter of their
// height and a few percent of their width first, and only real overlap counts.
export function overlaps(page, { shrinkY = 0.25, shrinkX = 0.04 } = {}) {
  const boxes = page.words
    // The invisible bullet (.r-bm) has no width on purpose: it only puts a "•" in the text.
    .filter((w) => w.text.trim() && w.text !== "•")
    .map((w) => {
      const dy = (w.y1 - w.y0) * shrinkY;
      const dx = (w.x1 - w.x0) * shrinkX;
      return { ...w, x0: w.x0 + dx, x1: w.x1 - dx, y0: w.y0 + dy, y1: w.y1 - dy };
    })
    .sort((a, b) => a.x0 - b.x0);
  const found = [];
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length && boxes[j].x0 < boxes[i].x1; j++) {
      const a = boxes[i];
      const b = boxes[j];
      if (a.y0 < b.y1 && b.y0 < a.y1) found.push(`"${a.text}" over "${b.text}" at ${Math.round(a.x0)},${Math.round(a.y0)}`);
    }
  }
  return found;
}

// Words outside the margins: at least `side` points from the left and right
// edges and `block` from the top and bottom (the printed margin is 34pt). A word's
// box is its font box, which reaches past the letters: by a good part of an em above and below
// a large name at tight line spacing. So the top and bottom are judged a seventh of the box in.
export function outsideMargins(page, { side = 20, block = 22 } = {}) {
  return page.words
    .filter((w) => {
      const slack = (w.y1 - w.y0) / 7;
      return w.x0 < side || w.x1 > page.width - side || w.y0 + slack < block || w.y1 - slack > page.height - block;
    })
    .map((w) => `"${w.text}" at ${Math.round(w.x0)},${Math.round(w.y0)} on a ${Math.round(page.width)} by ${Math.round(page.height)} page`);
}

// Lines of a page, top to bottom: words within a couple of points of each other vertically.
export function lines(page) {
  const sorted = [...page.words].sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0);
  const out = [];
  for (const w of sorted) {
    const last = out[out.length - 1];
    if (last && Math.abs(w.y0 - last.y0) < 3.5) {
      last.words.push(w);
      last.y1 = Math.max(last.y1, w.y1);
    } else out.push({ y0: w.y0, y1: w.y1, words: [w] });
  }
  return out.map((l) => ({ ...l, text: l.words.sort((a, b) => a.x0 - b.x0).map((w) => w.text).join(" ") }));
}

// A page that ends on a section heading with nothing under it (the content is on the next page).
export function loneHeading(pages, headings) {
  const set = new Set(headings.map(norm));
  const found = [];
  pages.forEach((page, i) => {
    if (i === pages.length - 1) return;
    const last = lines(page).at(-1);
    if (last && set.has(norm(last.text))) found.push(`page ${page.n} ends on the heading "${last.text}"`);
  });
  return found;
}

export function blankPages(pages) {
  return pages.filter((p) => p.words.filter((w) => w.text.trim()).length < 3).map((p) => `page ${p.n} has no text`);
}

// Arabic text comes back from a PDF with its letter order and ligatures
// changed (a lam-alef is read as alef, lam), so a right-to-left word is matched
// by its letters, sorted, with the alef forms and hamza marks made alike.
const rtlSignature = (word) =>
  [...word.normalize("NFKC").replace(/[\u064B-\u065F\u0670\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/[^\p{L}\p{N}]/gu, "")].sort().join("");

// Every leaf appears in the PDF's text, in the order of the markup, with real
// spaces between words. `rtl`: right-to-left pages are only checked for
// presence, because the order of mixed-direction text is the reader's to set.
export function readingOrder(raw, leaves, { rtl = false } = {}) {
  const text = norm(raw.join(" "));
  const squashed = text.replace(/ /g, "");
  const problems = [];
  if (rtl) {
    const seen = new Set(text.split(" ").map(rtlSignature));
    for (const leaf of leaves) {
      const word = norm(leaf.text).split(" ").find((w) => rtlSignature(w).length > 1);
      if (word && !seen.has(rtlSignature(word))) problems.push(`missing from the PDF text: "${word}"`);
    }
    return problems;
  }
  // A two-column page is printed page by page, so its side column's text comes
  // after the main column's on page one, then page two's main text: order is
  // checked within each column.
  const at = { main: 0, side: 0 };
  for (const leaf of leaves) {
    const phrase = firstWords(leaf.text, rtl ? 1 : 3);
    if (!phrase) continue;
    // A word longer than a narrow column breaks in the middle of itself.
    if (phrase.split(" ").some((word) => word.length >= 18)) continue;
    const col = leaf.col === "side" ? "side" : "main";
    const found = text.indexOf(phrase, rtl ? 0 : at[col]);
    if (found >= 0) {
      if (!rtl) at[col] = found + phrase.length;
      continue;
    }
    if (!rtl && text.indexOf(phrase) >= 0) problems.push(`out of order: "${phrase}"`);
    else if (phrase.includes(" ") && squashed.includes(phrase.replace(/ /g, ""))) problems.push(`no space characters in the PDF text: "${phrase}"`);
    else problems.push(`missing from the PDF text: "${phrase}"`);
  }
  return problems;
}

// All the checks for one printed resume. `pdfPages` is the PDF's own count;
// `previewPages` the editor preview's. Returns a list of { kind, detail }.
// A page that stops well short of the foot while more follows: something big was pushed whole to the
// next page (a column that will not split under a tall head did this). `margin` is the 12mm print margin in points.
export function gapAtFoot(pages, { margin = 34, max = 0.3 } = {}) {
  return pages.slice(0, -1).flatMap((p) => {
    const free = (p.height - margin - Math.max(0, ...p.words.map((w) => w.y1))) / (p.height - 2 * margin);
    return free > max ? [`page ${p.n} stops ${Math.round(free * 100)}% of the page short of the foot`] : [];
  });
}

// A font that is not a real embedded face: Type 3 glyphs (a faked bold or italic) read back with no spaces.
export function fontProblems(fonts) {
  return fonts.flatMap((f) => (f.type === "Type 3" ? [`${f.name} is printed as Type 3 glyphs (a weight the face does not have, or a variable font)`] : !f.embedded ? [`${f.name} is not embedded`] : []));
}

// Body text under the size the README promises (9.5pt = 12.67px). `leaves` carry their size in px as
// drawn (the text-size zoom included). Contact lines are small print and are left out.
export const MIN_TEXT_PX = (9.5 * 96) / 72;
export function smallText(leaves, { min = MIN_TEXT_PX } = {}) {
  const small = leaves.filter((l) => l.px && !l.small && l.px < min - 0.05);
  const sizes = [...new Set(small.map((l) => +l.px.toFixed(1)))].sort((a, b) => a - b);
  return small.length ? [`${small.length} line(s) of text are under 9.5pt (${sizes.map((px) => `${(px * 0.75).toFixed(1)}pt`).join(", ")}), e.g. "${small[0].text.slice(0, 40)}"`] : [];
}

export function checkPrint({ pages, raw, leaves, previewPages, rtl = false, fonts = [] }) {
  const out = [];
  const add = (kind, list) => list.slice(0, 4).forEach((detail) => out.push({ kind, detail }));
  if (previewPages !== pages.length) add("page count", [`the preview says ${previewPages} pages, the PDF has ${pages.length}`]);
  add("blank page", blankPages(pages));
  add("gap at the foot", gapAtFoot(pages));
  for (const page of pages) {
    add("overlap", overlaps(page));
    add("outside the margins", outsideMargins(page));
  }
  add("font", fontProblems(fonts));
  add("small text", smallText(leaves));
  add("lone heading", loneHeading(pages, leaves.filter((l) => l.heading).map((l) => l.text)));
  add("text", readingOrder(raw, leaves, { rtl }));
  return out;
}
