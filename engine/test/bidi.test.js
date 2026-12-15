import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { hasRtl, looksRtl, reorder, unshape } from "../lib/bidi.js";
import { extractText } from "../lib/text.js";

describe("reading right-to-left text back in order", () => {
  it("turns a word drawn in visual order, in presentation forms, into the word", () => {
    // "التعليم" as Chrome draws it: last letter first, each letter in its joined form.
    expect(unshape(reorder("ﻢﻴﻠﻌﺘﻟا", true))).toBe("التعليم");
  });

  it("keeps numbers, Latin words and the percent sign the right way round", () => {
    const logical = "خفّضت زمن الاستجابة بنسبة 40% في Payments API";
    const visual = reorder(logical, true);
    expect(visual).not.toBe(logical);
    expect(visual).toContain("Payments API");
    expect(reorder(visual, looksRtl(visual))).toBe(logical);
  });

  it("mirrors brackets drawn in right-to-left text", () => {
    expect(reorder(reorder("قادت (فريقًا) صغيرًا", true), true)).toBe("قادت (فريقًا) صغيرًا");
  });

  it("leaves left-to-right text alone", () => {
    expect(hasRtl("Built the billing service.")).toBe(false);
    expect(reorder(".Built the billing service", true)).toBe(".Built the billing service");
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
