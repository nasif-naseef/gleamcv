// Scripts the bundled fonts don't cover: the page uses a font installed on the
// machine for them, and prints empty boxes where there is none. render and
// doctor say so, naming the script, because a PDF with boxes looks fine to a
// program and wrong to a person.
import { execFile } from "node:child_process";

// fontconfig's name for the language, where one is a good test of "has a font for this script".
export const SCRIPTS = [
  { name: "Chinese or Japanese (Han)", test: /\p{Script=Han}/u, lang: "zh", fonts: "Noto Sans CJK" },
  { name: "Japanese (kana)", test: /[\p{Script=Hiragana}\p{Script=Katakana}]/u, lang: "ja", fonts: "Noto Sans CJK" },
  { name: "Korean", test: /\p{Script=Hangul}/u, lang: "ko", fonts: "Noto Sans CJK" },
  { name: "Thai", test: /\p{Script=Thai}/u, lang: "th", fonts: "Noto Sans Thai" },
  { name: "Hindi (Devanagari)", test: /\p{Script=Devanagari}/u, lang: "hi", fonts: "Noto Sans Devanagari" },
];

// The scripts in `text` that need a font from the machine.
export const scriptsIn = (text) => SCRIPTS.filter((s) => s.test.test(text));

// Every string of a resume, as one text.
export function allText(value) {
  const out = [];
  const walk = (v) => {
    if (typeof v === "string") out.push(v);
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") Object.values(v).forEach(walk);
  };
  walk(value);
  return out.join("\n");
}

// The sentence for a print that came out with empty boxes (the PDF text has empty glyphs).
export function missingFontNote(resume) {
  const names = scriptsIn(allText(resume)).map((s) => s.name);
  const fonts = [...new Set(scriptsIn(allText(resume)).map((s) => s.fonts))];
  return `Some letters printed as empty boxes: this computer has no font for ${names.join(", ") || "part of the text"}. Install ${fonts.join(" or ") || "a font for it"} and print again.`;
}

// Whether fontconfig knows a font for a language: true, false, or null when it can't be asked.
export function hasSystemFont(lang) {
  return new Promise((resolve) => {
    try {
      execFile("fc-list", [`:lang=${lang}`, "family"], { timeout: 5000 }, (error, stdout) => resolve(error ? null : stdout.trim().length > 0));
    } catch {
      resolve(null);
    }
  });
}

// The language code for a PDF's tag: the page language the person chose (theme.language), or, when that is
// the default English but the text is mostly Chinese, Japanese, Korean, Hindi or Thai (the page languages
// have no entry for them), the language of that script. Han with any kana is Japanese.
const TAG_SCRIPTS = [
  ["ja", /[\p{Script=Hiragana}\p{Script=Katakana}]/gu],
  ["ko", /\p{Script=Hangul}/gu],
  ["zh", /\p{Script=Han}/gu],
  ["hi", /\p{Script=Devanagari}/gu],
  ["th", /\p{Script=Thai}/gu],
];
export function pdfLanguage(resume) {
  const chosen = resume.theme?.language || "en";
  if (chosen !== "en") return chosen;
  // What the page prints, not the look (colours, fonts), the photo or the section order.
  const { theme, sections, mode, letter, ...content } = resume;
  const text = allText({ ...content, info: { ...content.info, photourl: "" } });
  const letters = (text.match(/\p{L}/gu) ?? []).length;
  if (!letters) return "en";
  const count = (re) => (text.match(re) ?? []).length;
  if (count(TAG_SCRIPTS[0][1]) / letters >= 0.1) return "ja";
  for (const [code, re] of TAG_SCRIPTS.slice(1)) if (count(re) / letters >= 0.3) return code;
  return "en";
}
