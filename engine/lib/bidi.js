// Right-to-left text in a PDF is stored in visual order: the glyphs of an
// Arabic or Hebrew word are drawn left to right, so its last letter comes
// first. Parsers put it back in reading (logical) order with the Unicode
// bidirectional algorithm (UAX #9), as PDFBox, poppler and Acrobat do; pdf.js
// only does it inside one text item, and Chrome's PDFs split Arabic into an
// item per joined letter. reorder() is the algorithm's implicit part (no
// embedding controls: a PDF has none), used to undo what pdf.js did to one
// item; toLogical() reads a whole drawn line back.

const RTL_RANGES = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc\u{10800}-\u{10fff}\u{1e800}-\u{1efff}]/u;
const ARABIC = /[\u0600-\u07bf\u0860-\u08ff\ufb50-\ufdff\ufe70-\ufefc]/u;

// The bidi class of one character, close enough for printed text.
function bidiClass(ch) {
  const c = ch.codePointAt(0);
  if (c === 0 || (c >= 0x200b && c <= 0x200d) || c === 0xfeff) return "BN";
  if (/\p{M}/u.test(ch)) return "NSM";
  if (c >= 0x0660 && c <= 0x0669) return "AN"; // Arabic-Indic digits
  if (c === 0x066b || c === 0x066c) return "AN"; // Arabic decimal and thousands separators
  if (c >= 0x06f0 && c <= 0x06f9) return "EN"; // Persian digits
  if (c === 0x060c) return "CS"; // Arabic comma
  if (RTL_RANGES.test(ch)) return ARABIC.test(ch) ? (/\p{L}/u.test(ch) ? "AL" : "ON") : /\p{L}/u.test(ch) ? "R" : "ON";
  if (/[0-9\u00b2\u00b3\u00b9\u2070-\u2079\u2080-\u2089]/.test(ch)) return "EN";
  if (ch === "+" || ch === "-" || ch === "\u2212") return "ES";
  if (/[#$%\u00a2-\u00a5\u00b0\u00b1\u2030-\u2034\u20a0-\u20cf]/.test(ch)) return "ET";
  if (/[,.:/\u00a0]/.test(ch)) return "CS";
  if (/\s/.test(ch)) return "WS";
  if (/[\p{L}\p{Nd}]/u.test(ch)) return "L";
  return "ON";
}

// A bracket or similar sign drawn in right-to-left text is drawn mirrored;
// the PDF holds the mirrored glyph, so reading it back mirrors it again.
const MIRROR = new Map(Object.entries({ "(": ")", ")": "(", "[": "]", "]": "[", "{": "}", "}": "{", "<": ">", ">": "<", "«": "»", "»": "«", "‹": "›", "›": "‹" }));

export const hasRtl = (text) => RTL_RANGES.test(text);

// The embedding level of each character (UAX #9 rules W1 to I2) in a
// paragraph that reads right to left (`rtl`) or left to right.
function levelsOf(chars, rtl) {
  const n = chars.length;
  const sos = rtl ? "R" : "L";
  const types = chars.map(bidiClass);

  // W1: a mark takes the class of the character before it.
  for (let i = 0; i < n; i++) if (types[i] === "NSM") types[i] = i ? types[i - 1] : sos;
  // W2: a European number after Arabic letters is an Arabic number. W3: AL is R.
  let strong = sos;
  for (let i = 0; i < n; i++) {
    const t = types[i];
    if (t === "L" || t === "R" || t === "AL") strong = t;
    else if (t === "EN" && strong === "AL") types[i] = "AN";
  }
  for (let i = 0; i < n; i++) if (types[i] === "AL") types[i] = "R";
  // W4: one separator between two numbers of the same kind joins them.
  for (let i = 1; i < n - 1; i++) {
    const [a, t, b] = [types[i - 1], types[i], types[i + 1]];
    if (t === "ES" && a === "EN" && b === "EN") types[i] = "EN";
    else if (t === "CS" && a === b && (a === "EN" || a === "AN")) types[i] = a;
  }
  // W5: currency and percent signs next to a European number belong to it.
  for (let i = 0; i < n; i++) {
    if (types[i] !== "ET") continue;
    let j = i;
    while (j < n && types[j] === "ET") j++;
    if ((i > 0 && types[i - 1] === "EN") || (j < n && types[j] === "EN")) for (let k = i; k < j; k++) types[k] = "EN";
    i = j - 1;
  }
  // W6: the remaining separators and terminators are neutral.
  for (let i = 0; i < n; i++) if (["ES", "ET", "CS", "BN"].includes(types[i])) types[i] = "ON";
  // W7: a European number after left-to-right text is left to right.
  strong = sos;
  for (let i = 0; i < n; i++) {
    const t = types[i];
    if (t === "L" || t === "R") strong = t;
    else if (t === "EN" && strong === "L") types[i] = "L";
  }
  // N1, N2: neutrals take the direction around them when both sides agree
  // (numbers count as right to left), else the paragraph's.
  const dirOf = (t) => (t === "L" ? "L" : t === "R" || t === "EN" || t === "AN" ? "R" : null);
  for (let i = 0; i < n; i++) {
    if (dirOf(types[i])) continue;
    let j = i;
    while (j < n && !dirOf(types[j])) j++;
    const before = i > 0 ? dirOf(types[i - 1]) : sos;
    const after = j < n ? dirOf(types[j]) : sos;
    const fill = before === after ? before : sos;
    for (let k = i; k < j; k++) types[k] = fill;
    i = j - 1;
  }
  // I1, I2.
  return types.map((t) => (rtl ? (t === "L" || t === "EN" || t === "AN" ? 2 : 1) : t === "R" ? 1 : t === "AN" || t === "EN" ? 2 : 0));
}

// Rule L2: reverses every run of characters at `level` or above.
function reverseRuns(chars, levels, level) {
  for (let i = 0; i < chars.length; i++) {
    if (levels[i] < level) continue;
    let j = i;
    while (j < chars.length && levels[j] >= level) j++;
    chars.splice(i, j - i, ...chars.slice(i, j).reverse());
    levels.splice(i, j - i, ...levels.slice(i, j).reverse());
    i = j - 1;
  }
}

// L4: a bracket in right-to-left text is drawn mirrored.
const mirrored = (chars, levels) => chars.map((ch, i) => (levels[i] % 2 && MIRROR.has(ch) ? MIRROR.get(ch) : ch));

// Text in reading order, as it is drawn (the algorithm's own direction).
export function reorder(text, rtl) {
  if (!hasRtl(text)) return text;
  const chars = [...text];
  const levels = levelsOf(chars, rtl);
  const out = mirrored(chars, levels);
  for (let level = Math.max(...levels); level >= 1; level--) reverseRuns(out, levels, level);
  return out.join("");
}

// Text as drawn (visual order, left to right) back in reading order. The
// levels can't be worked out again from drawn text (a number after an Arabic
// word and one after a Latin word are drawn alike), so this goes by what a
// drawn line shows: in a right-to-left line, the line reads from its right
// end, except that each stretch of Latin words and numbers (with the spaces
// and signs between them) still reads left to right, and brackets were drawn
// mirrored. In a left-to-right line, each stretch of Arabic or Hebrew reads
// from its right end, numbers inside it left to right.
export function toLogical(text, rtl) {
  if (!hasRtl(text)) return text;
  const chars = [...text];
  const types = chars.map(bidiClass);
  for (let i = 0; i < types.length; i++) if (types[i] === "NSM" || types[i] === "BN") types[i] = i ? types[i - 1] : "ON";
  // W5: in Hebrew a sign that ends or starts a number (%, $, £) next to one is drawn with it, so "45%"
  // reads "45%", not "%45". Not after an Arabic letter: there W2 makes the number Arabic-Indic
  // and the sign stays apart ("%40"), which is how Chrome draws it.
  if (!types.includes("AL")) {
    for (let i = 0; i < types.length; i++) if (types[i] === "ET" && types[i + 1] === "EN") types[i] = "EN";
    for (let i = types.length - 1; i >= 0; i--) if (types[i] === "ET" && types[i - 1] === "EN") types[i] = "EN";
  }
  const ltr = (t) => t === "L" || t === "EN" || t === "AN";
  const rtlLetter = (t) => t === "R" || t === "AL";
  // Stretches of `inside` characters, with what lies between two of them, but
  // never across a character of the other direction.
  const stretches = (inside, other) => {
    const out = [];
    for (let i = 0; i < chars.length; ) {
      if (!inside(types[i])) {
        out.push({ text: chars[i], stretch: false });
        i++;
        continue;
      }
      let end = i + 1;
      for (let j = i + 1; j < chars.length && !other(types[j]); j++) if (inside(types[j])) end = j + 1;
      out.push({ text: chars.slice(i, end).join(""), stretch: true });
      i = end;
    }
    return out;
  };
  if (rtl) {
    return stretches(ltr, rtlLetter)
      .reverse()
      .map((s) => (s.stretch ? s.text : (MIRROR.get(s.text) ?? s.text)))
      .join("");
  }
  return stretches(rtlLetter, (t) => t === "L")
    .map((s) => (s.stretch ? toLogical(s.text, true) : s.text))
    .join("");
}

// Which way a run of visual text reads: right to left when most of its letters
// are Arabic or Hebrew. (The first letter can't tell: in visual order it is
// the last one of a right-to-left line.)
export function looksRtl(text) {
  let rtl = 0;
  let ltr = 0;
  for (const ch of text) {
    const t = bidiClass(ch);
    if (t === "R" || t === "AL") rtl++;
    else if (t === "L") ltr++;
  }
  return rtl > 0 && rtl >= ltr;
}

// Arabic and Hebrew presentation forms (the shaped letter a PDF font maps its
// glyph to) back to the letters themselves, as parsers do (PDFBox, poppler).
const PRESENTATION_FORMS = /[\ufb1d-\ufb4f\ufb50-\ufdff\ufe70-\ufefc]+/gu;
export const unshape = (text) => text.replace(PRESENTATION_FORMS, (run) => run.normalize("NFKC"));
