// Which words of a job ad does a resume have? Deterministic, in the browser,
// no model: it finds the ad's names (tools, products, acronyms) and its
// repeated plain words, and checks each against the resume's text.
// It matches words, not meaning: "led" doesn't match "managed". That's for a
// person (or the tailor skill) to judge; this only shows where to look.
//
// Names are found by their spelling (Kafka, AWS, TypeScript, .NET, CI/CD), by
// being listed (a bulleted stack, "Terraform and Docker"), or by being an
// acronym. German capitalises every noun, so there a capital letter alone says
// nothing. Chinese, Japanese and Thai have no spaces: their words come from the
// platform's word splitter, which can differ between machines, so they are
// advice only.

// Scripts written without spaces between words.
const NS = "\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}\\p{Script=Thai}";
const W = `(?:(?![${NS}])[\\p{L}\\p{M}\\p{N}])`;
const TOKEN_SRC = `${W}(?:${W}|[+#.'’-])*(?<![.'’-])`;
// CI/CD, UI/UX, TCP/IP: all-capital parts joined by a slash (not 90k/yr or a web address).
const COMPOUND_SRC = "(?<![\\p{L}\\p{N}/.@:#-])\\p{Lu}[\\p{Lu}\\p{N}+#]*(?:/\\p{Lu}[\\p{Lu}\\p{N}+#]*)+(?![\\p{L}\\p{N}/])";
// .NET: a leading dot and a capital, not the end of a sentence or a file name.
const DOTTED_SRC = "(?<![\\p{L}\\p{N}.])\\.\\p{Lu}[\\p{L}\\p{N}+#]*";
const TOKENS = new RegExp(`(${COMPOUND_SRC})|(${DOTTED_SRC})|(${TOKEN_SRC})`, "gu");
const NON_SPACED_RUN = new RegExp(`[${NS}]+`, "gu");

const STOP_EN = `a about above after again all also an and any are as at be because been before being below between both but by can could did do does doing down during each few for from further had has have having he her here hers him his how i if in into is it its just me more most my no nor not now of off on once only or other our out over own same she should so some such than that the their them then there these they this those through to too under until up us very was we were what when where which while who whom why will with would you your
   able ability about across add apply based become being best build building business candidate candidates career company across day days deliver develop developing drive each effective empower ensure environment equal etc experience experienced familiarity first full great help high highly ideal including include includes industry join joining knowledge large like looking make many may need new offer one open opportunity part people plus position preferred product products provide required requirements responsibilities role roles skills solid strong support take team teams time using various want well within without work working world year years`;
// Ordinary words of the other page languages, so an ad in one of them doesn't list them as skills.
const STOP_BY_LANGUAGE = {
  de: `aber ab alle als also am an auch auf aus bei beim bereich bereits bieten bis bringen bringst bzw da dann das dass dein deine dem den der des die dies diese diesen dir doch du durch ein eine einem einen einer eines er es für gegen gute guten haben hat ich ihnen ihr ihre ihrer im in ins ist jahre jahren kann können kenntnisse mehr mit mitbringst nach nicht noch nur oder ohne profil sehr sich sie sind so soll sollen suchen über um und uns unser unsere unserem unseren unter von vom vor was wenn wer werden wie wir wird wo zu zum zur zusammenarbeit aufgaben arbeit arbeitszeiten erfahrung entwicklung fähigkeiten flexible mitarbeiter möglichkeit projekte stelle teil unternehmen verantwortung ausbildung studium bewerbung ihnen deiner deinem gehalt urlaub homeoffice weiterbildung betriebsrente berufserfahrung teamfähigkeit kommunikationsstärke entwickler team kunden`,
  es: `a al algo ante como con contra cual cuando de del desde donde durante el ella ellos en entre era es esta este esto estos experiencia equipo trabajo empresa fue ha han hasta hay la las le les lo los más me mi muy no nos nuestro nuestra o para pero por que se si sin sobre son su sus también tu tus un una uno unos y ya buscamos puesto conocimientos años`,
  fr: `a au aux avec ce ces cette dans de des du elle en entre est et il ils je la le les leur lui mais ne nos notre nous on ou par pas pour qu que qui sa se ses son sont sur tu un une vos votre vous expérience équipe poste entreprise nous recherchons connaissances années`,
  it: `a ai al alla alle anche che chi ci come con cui da dal dei del della delle di e è gli ha i il in la le lo ma nel nella non nostro nostra o per più se si sono su suo tra un una uno esperienza squadra azienda lavoro cerchiamo conoscenze anni`,
  pt: `a ao aos as com como da das de do dos e é ela ele em entre essa esse esta este eu foi há mais mas na nas nem no nos nossa nosso não o os ou para pela pelo por que se sem seu sua são um uma experiência equipe trabalho empresa procuramos conhecimentos anos`,
  nl: `aan als bij de dat der die dit een en er geen had heeft het hij hun ik in is je kan maar met naar niet nog of om ons onze op te tot uit van voor was we wij wordt ze zijn zo ervaring team werk bedrijf kennis jaren`,
  ar: `في من على إلى عن مع هذا هذه التي الذي أو و أن كان لدى بين خلال عند كل ذلك التي الخبرة فريق عمل شركة`,
  he: `של את על עם או גם כל לא זה זו הוא היא אנו אתה אתם ניסיון צוות עבודה חברה`,
  fa: `از در به با که این آن را برای یا هم است باید تجربه تیم کار شرکت`,
};
const STOP_SETS = Object.fromEntries(Object.entries(STOP_BY_LANGUAGE).map(([lang, text]) => [lang, new Set(text.split(/\s+/))]));
const STOP_EN_SET = new Set(STOP_EN.split(/\s+/));
// All-caps words that are filler or places, not skills.
const NOT_NAMES = new Set(["AND", "OR", "THE", "FOR", "ASAP", "EEO", "FAQ", "USA", "US", "UK", "EU", "CEO", "HR", "PM", "AM", "NOTE", "NEW"]);
// Words that, as a line or at the end of one, say the lines under them are a list of tools.
const STACK_HEADING = /(stack|tools?|tooling|technolog|\btech\b|platforms?|languages|frameworks?|skills?|requirements?|qualifications?|must.have|nice.to.have|you.(?:bring|have|will need)|your profile|we use|werkzeuge|kenntnisse|anforderungen|technologien|herramientas|requisitos|outils|compétences|strumenti|requisiti|ferramentas|requisitos|vereisten)/i;
const BULLET = /^\s*(?:[-*•–·▪◦‣]|\d+[.)])\s+/;
const ARABIC_PREFIX = /(^|[^\p{L}\p{N}\p{M}])[وبلكف](?=\p{Script=Latin})/gu;
const HEBREW_PREFIX = /(^|[^\p{L}\p{N}\p{M}])[ובלמהשכ][-־](?=\p{Script=Latin})|(^|[^\p{L}\p{N}\p{M}])[ובלמהשכ](?=\p{Script=Latin})/gu;

// A one-letter Arabic or Hebrew prefix glued to a Latin name ("وKubernetes", "ב-Python") is the word "and" or "in", not part of the name.
export function stripPrefixes(text) {
  return String(text ?? "").replace(ARABIC_PREFIX, "$1").replace(HEBREW_PREFIX, (m, a, b) => a ?? b ?? "");
}

// The language of an ad, by which language's small words it uses most; "en" when unsure.
export function adLanguage(text) {
  const counts = { en: 0 };
  for (const lang of Object.keys(STOP_SETS)) counts[lang] = 0;
  for (const m of String(text ?? "").toLowerCase().matchAll(TOKENS)) {
    const t = m[0];
    if (STOP_EN_SET.has(t)) counts.en += 1;
    for (const lang of Object.keys(STOP_SETS)) if (STOP_SETS[lang].has(t)) counts[lang] += 1;
  }
  let best = "en";
  for (const lang of Object.keys(STOP_SETS)) if (counts[lang] >= 5 && counts[lang] > counts[best] * 1.1) best = lang;
  return best;
}

// German capitalises every noun, so a capital says nothing there. A capitalised word is a
// possible tool when it does not look like a German noun: no common noun ending, not a word
// ads use for jobs and benefits, and not right after an article or an adjective.
const GERMAN_NOUN_END = /(ung|ungen|heit|keit|schaft|schaften|tät|tion|tionen|sion|ment|ismus|nis|nisse|tum|chen|lein|ling|ik|enz|anz|stärke|fähigkeit|kenntnisse|erfahrung|rente|geld|urlaub|zeit|zeiten|arbeit|bildung|ziele|büro|office|team|leiter|leitung|kraft|kräfte|wickler|wicklerin|ieur|ingenieur|berater|beraterin|inhaber|partner|bereich|stelle|aufgabe|aufgaben|gehalt|lohn|angebot|vorteile|möglichkeiten|projekte|kunden|prozesse|lösungen|anforderungen|voraussetzungen|abschluss|studium|ausbildung|bewerbung|unterlagen|standort|firma|konzern|gruppe|branche|markt|ziel|weg|jahr|jahre|tag|tage|woche|monat|mitarbeiter|mitarbeiterin|kollegen|kollegin|chef|chefin|stunden|vollzeit|teilzeit|zuschuss|zuschüsse|bonus|prämie|events|feier|getränke|obst|parkplatz|zugang|rabatt)$/;
const GERMAN_DET = new Set("der die das den dem des ein eine einen einem einer eines kein keine keinen unser unsere unserem unseren unserer euer eure dein deine deinen deinem deiner ihr ihre ihren ihrem ihrer mein meine meinen meinem meiner jede jeden jedem jeder jedes viele vielen alle allen einige mehrere weitere weiteren spannende spannenden attraktive attraktiven flexible flexiblen gute guten gutes moderne modernen interessante interessanten abwechslungsreiche abwechslungsreichen verantwortungsvolle verantwortungsvollen eigene eigenen erste ersten zweite neue neuen neues sehr gute".split(" "));
const GERMAN_VERBS = new Set("suchen bieten nutzen verwenden kennen beherrschen einsetzen arbeiten programmieren entwickeln erstellen betreiben verwalten haben sind mitbringen anwenden verstehen lernen".split(" "));
const sentenceStart = (text, index) => /(^|[.!?:;•\n]\s*|\s[-–—]\s+|^\s*[-*]\s+)$/.test(text.slice(Math.max(0, index - 6), index));

// Each line: where it starts, and whether it is a short list item and under a
// heading that introduces tools. Lines of one or two words one after another
// are a list too ("Python", "Kafka", "Postgres").
function lineMap(text) {
  const lines = [];
  let at = 0;
  for (const raw of text.split("\n")) {
    const body = raw.replace(BULLET, "");
    const count = (body.match(TOKENS) ?? []).length;
    lines.push({ start: at, end: at + raw.length, bullet: BULLET.test(raw), count, blank: !raw.trim(), text: raw });
    at += raw.length + 1;
  }
  let inStack = false;
  lines.forEach((line, i) => {
    const prose = /[.!?;]\s*$/.test(line.text.trim()) || line.count > 4;
    const heading = !line.bullet && !line.blank && line.count <= 5 && (/:\s*$/.test(line.text) || STACK_HEADING.test(line.text)) && !prose;
    const colon = line.text.indexOf(":");
    if (heading) inStack = STACK_HEADING.test(line.text);
    else if (!line.blank && !line.bullet && prose) inStack = false;
    line.inline = !line.bullet && colon > 0 && STACK_HEADING.test(line.text.slice(0, colon)) ? colon : -1; // "Tech stack: Python, Kafka"
    line.item = !line.blank && !heading && !prose && (line.bullet ? line.count <= 4 : line.count <= 2);
    line.stack = inStack && line.item;
  });
  const near = (j) => lines[j] && lines[j].item && !lines[j].bullet && lines[j].count <= 2;
  lines.forEach((line, i) => {
    line.run = line.item && !line.bullet && line.count <= 2 && (near(i - 1) || near(i + 1));
  });
  return lines;
}

// Words of a spaceless script (Chinese, Japanese, Thai), as the platform splits them.
function spacelessWords(text) {
  const out = [];
  if (typeof Intl === "undefined" || !Intl.Segmenter) return out;
  const split = new Intl.Segmenter(undefined, { granularity: "word" });
  for (const run of text.match(NON_SPACED_RUN) ?? []) {
    for (const part of split.segment(run)) {
      if (!part.isWordLike) continue;
      const word = part.segment;
      if ([...word].length >= 2) out.push(word);
    }
  }
  return out;
}
const KATAKANA = /^[\p{Script=Katakana}ー]{3,}$/u;

// Names and repeated words in an ad, with what was left out for room:
// { terms: [{ term, count, kind: "name" | "word" }], truncated, omitted, language }.
// Names are tools and products by their spelling (TypeScript, S3, Node.js,
// .NET, CI/CD, KPIs), capitalised words mid-sentence, and the items of a list of
// tools. Most frequent first, then in the order the ad gives them.
export function adTermsInfo(rawText, { maxNames = 40, maxWords = 12 } = {}) {
  const text = stripPrefixes(rawText);
  const language = adLanguage(text);
  const stop = language === "en" ? STOP_EN_SET : new Set([...STOP_EN_SET, ...STOP_SETS[language]]);
  const german = language === "de";
  const lines = lineMap(text);
  let li = 0;
  const found = new Map(); // lowercase -> entry
  for (const m of text.matchAll(TOKENS)) {
    const token = m[0].replace(/[’']s$/, "");
    const key = token.toLowerCase();
    if (token.length < 2 || stop.has(key) || /^\d+$/.test(token)) continue;
    while (lines[li + 1] && m.index > lines[li].end) li += 1;
    const line = lines[li];
    const after = text.slice(m.index + m[0].length, m.index + m[0].length + 14);
    const compound = Boolean(m[1] || m[2]);
    const inner = compound || /\p{Ll}\p{Lu}|\p{L}\d|\d\p{L}|\p{L}[.+#]/u.test(token);
    const acronym = /^\p{Lu}{2,}(?:-\p{Lu}{2,})*\d*s?$/u.test(token) && !NOT_NAMES.has(token.replace(/s$/, "")) && !NOT_NAMES.has(token);
    let capital = /^\p{Lu}\p{Ll}/u.test(token) && !sentenceStart(text, m.index);
    if (!capital && /^\p{Lu}\p{Ll}/u.test(token) && !german) {
      // At the start of a line or sentence: a name if the line is a list of tools, or the next word is in the same list.
      capital = line.stack || line.run || (line.inline > 0 && m.index > line.start + line.inline) || /^\s*(?:,\s*|\s(?:and|or|und|y|et|e|en|&)\s+)\p{Lu}/u.test(after);
    }
    if (german) {
      // Only a tool in a list ("Java und Python") counts at the start of a sentence; elsewhere any capitalised word
      // that does not look like a German noun does ("Erfahrung mit Terraform.").
      const isCap = /^\p{Lu}\p{Ll}/u.test(token);
      const listed = /^\s*(?:,\s*|\s(?:und|oder|&)\s+)\p{Lu}/u.test(after) || /\p{Lu}[\p{L}\p{N}+#.]*(?:,\s*|\s(?:und|oder|&)\s+)$/u.test(text.slice(Math.max(0, m.index - 14), m.index));
      const prev = (text.slice(Math.max(0, m.index - 30), m.index).match(/([\p{L}]+)[ \t]*$/u) ?? [])[1]?.toLowerCase() ?? "";
      const nounish = GERMAN_NOUN_END.test(key) || (/(?:e|er|es|em)$/.test(prev) && prev.length > 2) || GERMAN_DET.has(prev) || (/en$/.test(prev) && !GERMAN_VERBS.has(prev) && prev.length > 3 && !/^(?:mit|von|für|bei|aus|zum|zur)$/.test(prev));
      capital = isCap && !nounish && (!sentenceStart(text, m.index) || line.stack || line.run || line.inline > 0 || listed);
    }
    const entry = found.get(key) ?? { term: token, count: 0, name: false, capital: false, plain: false, first: m.index };
    entry.count += 1;
    // Spelling that is only ever a name's (Kafka, AWS, TypeScript) marks a name.
    entry.name ||= (inner || acronym) && !NOT_NAMES.has(token);
    entry.capital ||= capital;
    entry.plain ||= token === key; // also written in lowercase somewhere: an ordinary word, as in "Data Engineer ... data quality"
    if (/\p{Lu}/u.test(token) && !/\p{Lu}/u.test(entry.term)) entry.term = token; // prefer the capitalised spelling
    found.set(key, entry);
  }
  const all = [...found.values()].map((e) => ({ ...e, name: e.name || (e.capital && !e.plain) }));
  const order = (a, b) => b.count - a.count || a.first - b.first;
  const nameList = all.filter((e) => e.name).sort(order);
  const wordList = all.filter((e) => !e.name && e.count >= 3 && e.term.length >= 4).sort(order);

  // Chinese, Japanese and Thai: loanwords in katakana are names; other words count when repeated.
  const spaceless = new Map();
  for (const w of spacelessWords(text)) spaceless.set(w, (spaceless.get(w) ?? 0) + 1);
  const katakana = [...spaceless].filter(([w]) => KATAKANA.test(w)).map(([term, count]) => ({ term, count, first: text.indexOf(term), kind: "name" }));
  const kanaWords = [...spaceless].filter(([w, n]) => !KATAKANA.test(w) && n >= 2).map(([term, count]) => ({ term, count, first: text.indexOf(term), kind: "word" }));

  const names = [...nameList.map((e) => ({ term: e.term, count: e.count, kind: "name", first: e.first })), ...katakana].sort(order);
  const words = [...wordList.map((e) => ({ term: e.term.toLowerCase(), count: e.count, kind: "word", first: e.first })), ...kanaWords].sort(order);
  const omitted = Math.max(0, names.length - maxNames) + Math.max(0, words.length - maxWords);
  const strip = ({ term, count, kind }) => ({ term, count, kind });
  return {
    terms: [...names.slice(0, maxNames).map(strip), ...words.slice(0, maxWords).map(strip)],
    truncated: omitted > 0,
    omitted,
    language,
  };
}

// How much of the ad's letters are not Latin: Arabic, Hebrew, Hindi, Thai, Chinese, Japanese and the like.
// Their words are not capitalised, so a name can't be told from a plain word by spelling.
export function nonLatinShare(text) {
  const letters = String(text ?? "").match(/\p{L}/gu) ?? [];
  if (!letters.length) return 0;
  return letters.filter((c) => !/\p{Script=Latin}/u.test(c)).length / letters.length;
}
export const OTHER_SCRIPT_NOTE =
  "Most of this ad is not in Latin letters. Its names written in Latin letters (Python, SQL) and its repeated words are checked; a skill the resume lacks and the ad names only in its own script can't be found. The resume's own skills that the ad also mentions are listed.";

// The resume's listed skills that an ad written in another script mentions: the one reliable match there,
// since the resume's own words are known. Each is a term the resume has.
export function skillsInAd(adText, resume) {
  const text = stripPrefixes(adText).toLowerCase();
  const out = [];
  const seen = new Set();
  for (const raw of Array.isArray(resume?.skills) ? resume.skills : []) {
    const term = String(raw ?? "").replace(/\*\*|__/g, "").trim();
    const key = term.toLowerCase();
    if (term.length < 2 || seen.has(key) || !has(text, term)) continue;
    seen.add(key);
    out.push({ term, count: 1, kind: "skill" });
  }
  return out;
}

export const adTerms = (text, options) => adTermsInfo(text, options).terms;

// Every string a resume prints, as one text (not the look, letter or order, and not the photo's data).
const SKIP = new Set(["theme", "letter", "sections", "mode", "photourl"]);
export function resumeText(resume) {
  const out = [];
  const walk = (value) => {
    if (typeof value === "string") out.push(value);
    else if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) if (!SKIP.has(k)) walk(v);
  };
  walk(resume);
  return out.join("\n");
}

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const spaceless = new RegExp(`[${NS}]`, "u");
const has = (text, term) => {
  const t = term.toLowerCase();
  if (spaceless.test(t)) return text.includes(t); // no spaces between words: a plain substring
  return new RegExp(`(^|[^\\p{L}\\p{N}\\p{M}+#])${escape(t)}(?![\\p{L}\\p{N}\\p{M}+#])`, "u").test(text);
};

// Each term with whether the resume has it, and the totals.
export function matchTerms(terms, resume) {
  const text = stripPrefixes(resumeText(resume)).toLowerCase().replace(/[‘’]/g, "'");
  const matched = terms.map((t) => ({ ...t, found: has(text, t.term) }));
  return { terms: matched, found: matched.filter((t) => t.found).length, total: matched.length };
}
