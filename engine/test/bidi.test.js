import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { hasRtl, looksRtl, reorder, toLogical, unshape } from "../lib/bidi.js";
import { extractText, readLine } from "../lib/text.js";

describe("reading right-to-left text back in order", () => {
  it("turns a word drawn in visual order, in presentation forms, into the word", () => {
    // "التعليم" as Chrome draws it: last letter first, each letter in its joined form.
    expect(unshape(toLogical("ﻢﻴﻠﻌﺘﻟا", true))).toBe("التعليم");
  });

  it("keeps numbers, Latin words and the percent sign the right way round", () => {
    for (const logical of ["خفّضت زمن الاستجابة بنسبة 40% في Payments API", "خفّضت زمن الاستجابة بنسبة 40%", "قادت فريقًا (من 2.5 ثانية) من 5 مهندسين"]) {
      const visual = reorder(logical, true);
      expect(visual).not.toBe(logical);
      expect(toLogical(visual, looksRtl(visual))).toBe(logical);
    }
    // As Chrome draws a line ending in "40%": the percent sign on the left.
    expect(reorder("بنسبة 40%", true)).toBe("%40 ةبسنب");
  });

  it("mirrors brackets drawn in right-to-left text", () => {
    expect(toLogical(reorder("قادت (فريقًا) صغيرًا", true), true)).toBe("قادت (فريقًا) صغيرًا");
  });

  it("leaves left-to-right text alone", () => {
    expect(hasRtl("Built the billing service.")).toBe(false);
    expect(toLogical(".Built the billing service", true)).toBe(".Built the billing service");
    expect(looksRtl("Workshop Assistant, ﻦﻵا")).toBe(false);
  });

  it("reads lam-alef and other ligatures as their letters", () => {
    expect(unshape("ﻻ")).toBe("لا");
    expect(unshape("ﺍﻟﻠﻐﺎﺕ")).toBe("اللغات");
  });
});

// A page Chrome printed with Arabic in a font whose every shaped letter maps
// to a code point (fixtures/arabic-chrome.pdf, Tajawal): pdf.js alone gets one
// item per joined letter, in visual order.
describe("text of a printed Arabic page", () => {
  it("comes out in reading order, as letters", async () => {
    const { pages } = await extractText(await readFile(new URL("./fixtures/arabic-chrome.pdf", import.meta.url)));
    expect(pages[0].split("\n")).toEqual([
      "التعليم",
      "التعليم الخبرة المهنية المهارات باستخدام مهندسة برمجيات قادت فريقًا من 5 مهندسين خفّضت زمن الاستجابة بنسبة 40% درجة خارج",
    ]);
  });
});

// Items as pdf.js gives them for Chrome's PDFs (taken from a printed page):
// one per joined letter, left to right, with the spaces pdf.js guesses itself.
const item = (str, x, width, dir = "rtl") => ({ str, dir, width, transform: [9.7, 0, 0, 9.7, x, 500], hasEOL: false });
describe("a printed line of text items", () => {
  it("keeps a vowel mark on its letter, without the zero-width space pdf.js adds after it", () => {
    // "خفّضت", visual order: ت ض (shadda) ف خ
    const items = [item("ﺖ", 515.06, 8.72), item("ﻀ", 523.77, 9.9), item("ّ", 535.51, 0, "ltr"), item(" ", 533.67, 0, "ltr"), item("ﻔ", 533.67, 5.42), item("ﺧ", 539.09, 5.4)];
    expect(readLine(items)).toBe("خفّضت");
  });

  it("drops a guessed space in the gap after a letter that doesn't join the next, and keeps real spaces", () => {
    // "من فريقًا": the gap after ر inside the word is narrower than a space.
    const items = [
      item("ﺎ", 388.46, 2.05), item("ً", 392.11, 0, "ltr"), item(" ", 390.51, 0, "ltr"), item("ﻘ", 390.51, 4.67), item("ﻳ", 395.18, 2.17),
      item(" ", 397.34, 1.49, "ltr"), item("ﺮ", 398.46, 2.15), item("ﻓ", 400.61, 4.31), item(" ", 404.92, 2.5, "ltr"), item("ﻦ", 407.42, 4.3), item("ﻣ", 411.72, 4.31),
    ];
    expect(readLine(items)).toBe("من فريقًا");
  });

  it("keeps separate pieces of a line in the order they were drawn", () => {
    // A title on the right of a right-to-left page, then a word on the left.
    const items = [item("Workshop Assistant", 399.1, 90, "ltr"), item("ﻦ", 45, 5), item("ﻵ", 50, 6), item("ا", 56, 2.5)];
    expect(readLine(items)).toBe("Workshop Assistant الآن");
  });

  it("reads a range of years on a right-to-left line from its first year, and leaves one on a left-to-right line alone", () => {
    const line = [item("2022 – 2019", 45, 50, "ltr"), item("ﻦ", 400, 5), item("ﻣ", 405, 5)];
    expect(readLine(line)).toBe("2019 – 2022 من");
    expect(readLine([item("2019 – 2022", 45, 50, "ltr"), item("Engineer", 400, 40, "ltr")])).toBe("2019 – 2022Engineer");
    expect(readLine([item("03/2022 – 06/2019", 45, 60, "ltr"), item("ﻦ", 400, 5)])).toBe("06/2019 – 03/2022 ن");
    expect(readLine([item("Mar 2023 – Present", 45, 80, "ltr"), item("ﻦ", 400, 5)])).toBe("Mar 2023 – Present ن");
  });
});

// A whole Arabic resume as the Shortlist site printed it from a share link
// (fixtures/arabic-resume.pdf, Tajawal, a fictional person).
describe("text of a printed Arabic resume", () => {
  it("keeps headings, titles, dates and skills apart, and vowel marks on their words", async () => {
    const { pages } = await extractText(await readFile(new URL("./fixtures/arabic-resume.pdf", import.meta.url)));
    const text = pages.join("\n");
    expect(text).toContain("الخبرة المهنية مهندسة برمجيات أولى 2022 – الآن");
    expect(text).toContain("layla.haddad@example.com +971 4 555 0199 دبي، الإمارات github.com/layla-example");
    expect(text).toContain("المهارات JavaScript React Node.js PostgreSQL تصميم واجهات");
    expect(text).toContain("قدت فريقاً من خمسة مهندسين");
  });

  it("reads a range of years from its first year, as a right-to-left page draws it from the right", async () => {
    const { pages } = await extractText(await readFile(new URL("./fixtures/arabic-resume.pdf", import.meta.url)));
    const text = pages.join("\n");
    expect(text).toContain("مطورة واجهات 2019 – 2022");
    expect(text).toContain("التعليم جامعة الشارقة 2015 – 2019");
    expect(text).toContain("مهندسة برمجيات أولى 2022 – الآن");
    expect(text).toContain("+971 4 555 0199"); // a phone number is kept left to right on the page
  });
});
