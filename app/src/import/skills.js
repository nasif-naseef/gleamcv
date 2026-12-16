// Lists: skills, interests, achievements, languages. Each piece stays as written; the split is only at
// commas, semicolons, bullets and gaps. A label ("Programming: Python, Go") is kept as a note, not lost.
import { tidy } from "./dates.js";

const LABELLED = /^([\p{L}][\p{L}\p{N} &/+.-]{1,40}):\s+(.+)$/u;

export function tags(block, { commas = true } = {}) {
  const out = [];
  const left = [];
  for (const line of block) {
    const sources = line.parts.length > 1 ? line.parts : [line.text];
    for (const source of sources) {
      let text = source;
      const labelled = LABELLED.exec(text);
      if (labelled && /,|;/.test(labelled[2])) {
        left.push({ text: `${labelled[1]}:`, where: "Skills" });
        text = labelled[2];
      }
      const split = commas ? text.split(/\s*[,;•·|●]\s+|\s*[;•·●]\s*|,\s*(?=\p{Lu})/u) : text.split(/\s*[;•·|●]\s+/);
      for (const piece of split) {
        const t = tidy(piece);
        if (t) out.push(t.length > 200 ? t.slice(0, 200) : t);
      }
    }
  }
  return { tags: out, left };
}

// "English (Native)", "German - B2", "Englisch: Muttersprache", "Spanish". Entries of { name, level }.
export function languageEntries(block) {
  const entries = [];
  for (const line of block) {
    const sources = line.parts.length > 1 && line.parts.length <= 3 ? [line.parts.join("  ")] : [line.text];
    for (const source of sources) {
      // "English (Native), French (Intermediate)" is two languages; commas inside brackets are not splits.
      const items = source.split(/,\s*(?![^(]*\))|;\s*|\s+[•·|]\s+/).map((s) => s.trim()).filter(Boolean);
      for (const item of items) {
        const m = /^(\p{L}[\p{L} .'’-]*?)\s*(?:[(\[]\s*(.+?)\s*[)\]]|\s[-–—]\s(.+)|:\s*(.+)|\s{2,}(.+))$/u.exec(item);
        if (m) entries.push({ name: m[1].trim(), level: (m[2] ?? m[3] ?? m[4] ?? m[5]).trim() });
        else entries.push({ name: item, level: "" });
      }
    }
  }
  return entries;
}
