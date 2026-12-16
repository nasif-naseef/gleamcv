// What a fixture says, before it is laid out: the person's text with dates written in the
// chosen form. Fixtures return this as the "truth" the reader is scored against.
const LOCALES = { en: "en-US", gb: "en-GB", de: "de-DE", fr: "fr-FR", es: "es-ES", pt: "pt-PT", nl: "nl-NL", it: "it-IT" };
const PRESENT = { en: "Present", de: "heute", fr: "aujourd'hui", es: "actualidad", pt: "atualmente", nl: "heden", it: "oggi" };
const TO = { en: " - ", de: " bis ", fr: " à ", es: " a ", pt: " a ", nl: " tot ", it: " a " };

const month = (m, locale, width) => new Intl.DateTimeFormat(LOCALES[locale], { month: width }).format(new Date(2000, m - 1, 1)).replace(/\.$/, "");
const two = (n) => String(n).padStart(2, "0");

// d: [year, month] | "now". style: how the date is written.
export function writeDate(d, style, lang) {
  if (d === "now") return PRESENT[lang] ?? PRESENT.en;
  const [y, m] = d;
  switch (style) {
    case "mon y": return `${month(m, lang === "en" ? "en" : lang, "short")} ${y}`;
    case "mon. y": return `${month(m, lang === "en" ? "gb" : lang, "short")}. ${y}`;
    case "month y": return `${month(m, lang, "long")} ${y}`;
    case "mm/yyyy": return `${two(m)}/${y}`;
    case "m/yyyy": return `${m}/${y}`;
    case "mm.yyyy": return `${two(m)}.${y}`;
    case "yyyy-mm": return `${y}-${two(m)}`;
    case "y": return String(y);
    default: throw new Error(`unknown date style ${style}`);
  }
}

export const HEADINGS = {
  en: { summary: "Profile", experience: "Experience", education: "Education", skills: "Skills", languages: "Languages", contact: "Contact" },
  de: { summary: "Profil", experience: "Berufserfahrung", education: "Ausbildung", skills: "Kenntnisse", languages: "Sprachen", contact: "Kontakt" },
  fr: { summary: "Profil", experience: "Expérience professionnelle", education: "Formation", skills: "Compétences", languages: "Langues", contact: "Contact" },
  es: { summary: "Perfil", experience: "Experiencia laboral", education: "Formación", skills: "Habilidades", languages: "Idiomas", contact: "Contacto" },
  pt: { summary: "Perfil", experience: "Experiência profissional", education: "Formação", skills: "Competências", languages: "Idiomas", contact: "Contacto" },
  nl: { summary: "Profiel", experience: "Werkervaring", education: "Opleiding", skills: "Vaardigheden", languages: "Talen", contact: "Contact" },
  it: { summary: "Profilo", experience: "Esperienza lavorativa", education: "Istruzione", skills: "Competenze", languages: "Lingue", contact: "Contatti" },
};

// options: dates (style), sep (between the two dates), lang (of the page's words, default the person's)
export function prepare(p, options = {}) {
  const lang = options.lang ?? p.lang;
  const style = options.dates ?? "mon y";
  const sep = options.sep ?? TO[lang] ?? " - ";
  const fmt = (d) => writeDate(d, style, lang);
  const jobs = (options.jobs ?? p.jobs).map((j, i) => {
    const each = options.datesPer ? (d) => writeDate(d, options.datesPer[i % options.datesPer.length], lang) : fmt;
    const from = each(j.from);
    const to = each(j.to);
    return { title: j.title, company: j.company, from, to, range: `${from}${sep}${to}`, bullets: j.bullets };
  });
  const education = p.education.map((e) => {
    const from = fmt(e.from);
    const to = fmt(e.to);
    return { school: e.school, course: e.course, from, to, range: `${from}${sep}${to}` };
  });
  const truth = {
    name: p.name,
    title: p.title,
    email: p.email,
    phone: p.phone,
    location: p.location,
    summary: p.summary,
    jobs: jobs.map(({ title, company, from, to, bullets }) => ({ title, company, from, to, bullets })),
    education: education.map(({ school, course, from, to }) => ({ school, course, from, to })),
    skills: p.skills,
  };
  return { p, lang, h: HEADINGS[lang] ?? HEADINGS.en, jobs, education, truth, sep, present: PRESENT[lang] };
}
