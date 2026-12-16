import { describe, expect, it } from "vitest";
import { blankPages, checkPrint, fontProblems, gapAtFoot, lines, loneHeading, outsideMargins, overlaps, readingOrder, smallText } from "./checks.mjs";

const w = (text, x0, y0, x1 = x0 + text.length * 6, y1 = y0 + 12) => ({ text, x0, y0, x1, y1 });
const page = (words, n = 1) => ({ n, width: 595, height: 842, words });

describe("print checks", () => {
  it("finds words that really overlap and ignores lines set tight", () => {
    expect(overlaps(page([w("Skills", 60, 100), w("Product", 70, 104)]))).toHaveLength(1);
    expect(overlaps(page([w("Maya", 60, 100), w("Product", 60, 111)]))).toEqual([]);
    expect(overlaps(page([w("Maya", 60, 100), w("Okafor", 100, 100)]))).toEqual([]);
  });

  it("finds words outside the margins", () => {
    expect(outsideMargins(page([w("ok", 60, 100)]))).toEqual([]);
    expect(outsideMargins(page([w("far", 5, 100)]))).toHaveLength(1);
    expect(outsideMargins(page([w("low", 60, 835)]))).toHaveLength(1);
    expect(outsideMargins(page([w("wide", 560, 100, 600, 112)]))).toHaveLength(1);
  });

  it("groups words into lines", () => {
    const l = lines(page([w("Experience", 60, 100), w("Senior", 200, 101), w("PM", 250, 101), w("Next", 200, 130)]));
    expect(l.map((x) => x.text)).toEqual(["Experience Senior PM", "Next"]);
  });

  it("finds a page that ends on a heading, but not the last page", () => {
    const pages = [page([w("Projects", 60, 780)], 1), page([w("Projects", 60, 700)], 2)];
    expect(loneHeading(pages, ["PROJECTS"])).toHaveLength(1);
    expect(loneHeading([pages[1]], ["Projects"])).toEqual([]);
    expect(loneHeading([page([w("Skills", 60, 780), w("SQL", 60, 800)], 1), pages[1]], ["Skills"])).toEqual([]);
  });

  it("finds a blank page", () => {
    expect(blankPages([page([w("a", 1, 1)], 1), page([w("Hello", 60, 60), w("world", 100, 60), w("again", 140, 60)], 2)])).toHaveLength(1);
  });

  it("finds a page that stops far short of the foot while more follows", () => {
    const short = { ...page([w("Maya", 60, 100)], 1), height: 842 };
    const full = { ...page([w("Skills", 60, 790)], 1), height: 842 };
    const last = { ...page([w("End", 60, 100)], 2), height: 842 };
    expect(gapAtFoot([short, last])).toHaveLength(1);
    expect(gapAtFoot([full, last])).toEqual([]);
    expect(gapAtFoot([short])).toEqual([]);
  });

  it("reads the text back in order, with spaces", () => {
    const leaves = [{ text: "Maya Okafor" }, { text: "Senior Product Manager" }, { text: "• Own invoicing for customers" }];
    expect(readingOrder(["Maya Okafor Senior Product Manager Own invoicing for customers"], leaves)).toEqual([]);
    expect(readingOrder(["MayaOkafor SeniorProductManager Owninvoicingforcustomers"], leaves).join()).toMatch(/no space characters/);
    expect(readingOrder(["Senior Product Manager Maya Okafor Own invoicing for customers"], leaves).join()).toMatch(/out of order/);
    expect(readingOrder(["Maya Okafor"], leaves).join()).toMatch(/missing/);
    expect(readingOrder(["Own invoicing for customers Senior Product Manager Maya Okafor"], leaves, { rtl: true })).toEqual([]);
    // Two columns printed page by page: each column is in order on its own.
    const cols = [{ text: "Experience", col: "main" }, { text: "Skills", col: "side" }, { text: "Earlier jobs", col: "main" }];
    expect(readingOrder(["Experience Skills Earlier jobs"], cols)).toEqual([]);
    expect(readingOrder(["Experience Earlier jobs Skills"], cols)).toEqual([]);
    expect(readingOrder(["Earlier jobs Experience Skills"], cols).join()).toMatch(/out of order/);
  });

  it("puts it together", () => {
    const result = checkPrint({ pages: [page([w("Maya", 60, 60), w("Okafor", 100, 60), w("Hello", 160, 60)])], raw: ["Maya Okafor Hello"], leaves: [{ text: "Maya Okafor" }], previewPages: 2 });
    expect(result.map((r) => r.kind)).toEqual(["page count"]);
  });

  it("finds a font printed as Type 3 glyphs, or not embedded", () => {
    expect(fontProblems([{ name: "AAAAAA+Mona-Sans", type: "CID TrueType", embedded: true }])).toEqual([]);
    expect(fontProblems([{ name: "AAAAAA+InstrumentSerif-Regular", type: "Type 3", embedded: true }])).toHaveLength(1);
    expect(fontProblems([{ name: "Arial", type: "TrueType", embedded: false }])).toHaveLength(1);
  });

  it("finds body text under 9.5pt, but not contact lines", () => {
    const leaf = (px, extra = {}) => ({ text: "A line of body text", px, ...extra });
    expect(smallText([leaf(13.4), leaf(12.7)])).toEqual([]);
    expect(smallText([leaf(13.4), leaf(9)])).toHaveLength(1);
    expect(smallText([leaf(11, { small: true })])).toEqual([]);
    expect(smallText([leaf(9), leaf(9)])[0]).toMatch(/2 line\(s\).*6\.8pt/);
  });

  it("reports a small font and a Type 3 font through checkPrint", () => {
    const pages = [page([w("Maya", 60, 100), w("Okafor", 100, 100), w("Product", 160, 100)])];
    const kinds = checkPrint({ pages, raw: ["Maya Okafor Product"], leaves: [{ text: "Maya Okafor Product", px: 9 }], previewPages: 1, fonts: [{ name: "X", type: "Type 3", embedded: true }] }).map((p) => p.kind);
    expect(kinds).toEqual(expect.arrayContaining(["font", "small text"]));
  });
});
