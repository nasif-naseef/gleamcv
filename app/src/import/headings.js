import { plain } from "./fold.js";
import en from "./headings/en.js";
import de from "./headings/de.js";
import fr from "./headings/fr.js";
import es from "./headings/es.js";
import pt from "./headings/pt.js";
import nl from "./headings/nl.js";
import it from "./headings/it.js";

// Section headings, one module per language in headings/. The language comes from where a phrase is unique
// to it, so the page can be set to the language of the resume. A new language is one more module in TABLES
// (see README.md); the order here only decides the order of `langs` for a phrase two languages share.
export const TABLES = [en, de, fr, es, pt, nl, it];
// Which part a phrase starts when two parts list it: the earlier one here.
const PARTS = ["summary", "experience", "education", "skills", "contact", "projects", "certificates", "languages", "volunteering", "interests", "achievements", "references"];

// phrase -> { id, langs[] }
const INDEX = new Map();
for (const id of PARTS) {
  for (const { lang, parts } of TABLES) {
    for (const phrase of parts[id] ?? []) {
      const key = plain(phrase);
      const hit = INDEX.get(key);
      if (!hit) INDEX.set(key, { id, langs: [lang] });
      else if (hit.id === id && !hit.langs.includes(lang)) hit.langs.push(lang);
    }
  }
}

// If the line is a section heading we know, { id, langs }; else null.
// A heading is short and says nothing else, though it may carry a colon, a count or "(continued)".
export function headingKind(text) {
  if (text.length > 60) return null;
  const cleaned = text.replace(/\((?:continued|cont\.?|suite|forts\.?|continuación|continuação|vervolg|segue)\)/i, "").replace(/^\s*\d+[.)]\s*/, "");
  return INDEX.get(plain(cleaned)) ?? null;
}

export const LANGUAGES = TABLES.map((t) => t.lang);
