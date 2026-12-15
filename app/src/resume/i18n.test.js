import { describe, expect, it } from "vitest";
import { LANGUAGES, direction, strings } from "./i18n";
import { PAGE_OPTIONS } from "./model";

describe("page language", () => {
  it("has every string in every language", () => {
    const keys = Object.keys(strings("en"));
    for (const lang of Object.keys(LANGUAGES)) expect(Object.keys(strings(lang))).toEqual(keys);
    expect(PAGE_OPTIONS.language).toEqual(Object.keys(LANGUAGES));
  });

  it("translates only the stored 'Present', and falls back to English", () => {
    expect(strings("fr").end("Present")).toBe("aujourd’hui");
    expect(strings("fr").end(" present ")).toBe("aujourd’hui");
    expect(strings("fr").end("2023")).toBe("2023");
    expect(strings("xx").experience).toBe("Experience");
  });

  it("prints Italian headings, its 'Present' and its suggested levels", () => {
    const it = strings("it");
    expect(it.experience).toBe("Esperienza lavorativa");
    expect(it.end("Present")).toBe("oggi");
    expect(it.level("Fluent")).toBe("Fluente");
    expect(it.level("Native")).toBe("Madrelingua");
  });

  it("translates the suggested language levels, and nothing the user typed themselves", () => {
    for (const lang of Object.keys(LANGUAGES)) expect(Object.keys(strings(lang).levels)).toEqual(Object.keys(strings("en").levels));
    expect(strings("de").level("Fluent")).toBe("Fließend");
    expect(strings("de").level(" native ")).toBe("Muttersprache");
    expect(strings("fr").level("C1")).toBe("C1");
    expect(strings("en").level("Conversational")).toBe("Conversational");
  });
});

describe("right-to-left page languages", () => {
  it("has Arabic, Hebrew and Persian, with their headings, 'Present' and levels", () => {
    expect(LANGUAGES.ar).toBe("العربية");
    expect(LANGUAGES.he).toBe("עברית");
    expect(LANGUAGES.fa).toBe("فارسی");
    expect(strings("ar").experience).toBe("الخبرة المهنية");
    expect(strings("ar").end("Present")).toBe("حتى الآن");
    expect(strings("ar").level("Native")).toBe("اللغة الأم");
    expect(strings("he").education).toBe("השכלה");
    expect(strings("fa").skills).toBe("مهارت‌ها");
  });

  it("knows each language's writing direction", () => {
    for (const lang of ["ar", "he", "fa"]) expect(direction(lang)).toBe("rtl");
    for (const lang of ["en", "de", "it", "xx", undefined]) expect(direction(lang)).toBe("ltr");
  });
});
