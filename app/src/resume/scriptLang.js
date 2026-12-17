// The language to mark a page with when its text is in a script the page-language list does not
// cover. The mark picks the font's letterforms and the line breaking: Chinese text marked "en"
// prints with Japanese forms. Kana means Japanese, hangul Korean, Thai and Devanagari their own,
// and Han characters alone mean Simplified Chinese (the text cannot say Traditional).
// Returns null when the text is in the page language's own script.
const count = (letters, test) => letters.filter((c) => test.test(c)).length;
const KANA = /[\p{Script=Hiragana}\p{Script=Katakana}]/u;
const HAN = /\p{Script=Han}/u;
const MOSTLY = 0.3; // a page in a script has at least this share of its letters in it

export function scriptLang(texts) {
  const letters = (texts.filter((t) => typeof t === "string").join(" ").match(/\p{L}/gu) ?? []);
  if (!letters.length) return null;
  const share = (test) => count(letters, test) / letters.length;
  const kana = count(letters, KANA);
  // Kana among the characters make it Japanese, even when most of them are Han.
  if (kana > 0 && share(KANA) + share(HAN) >= MOSTLY) return "ja";
  if (share(/\p{Script=Hangul}/u) >= MOSTLY) return "ko";
  if (share(/\p{Script=Thai}/u) >= MOSTLY) return "th";
  if (share(/\p{Script=Devanagari}/u) >= MOSTLY) return "hi";
  if (share(HAN) >= MOSTLY) return "zh-Hans";
  return null;
}
