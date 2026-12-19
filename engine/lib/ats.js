// ATS check: does the printed PDF survive an applicant tracking system's
// parser? Renders the resume, extracts the PDF's text layer (what parsers
// read), and checks it against what the resume says should be there. All
// checks are deterministic; judgement (is this a good resume?) is left to the
// critique skill.
import { render } from "./render.js";
import { extractText, listFonts } from "./text.js";
import { CUSTOM_EDITOR, ENTRY_EDITORS, FONT_OPTIONS, LANGUAGES, bulletLines, getMode, getTemplate, hasOwnText, headOf, languageHead, present, strings, stripInline, visibleSections, weakColors } from "../dist/model.js";

const ENTRY_DATES = new Set(["experience", "education", "volunteering"]);
// The line under an entry's title, and its bullets or description, per section.
const ORG_KEY = { experience: "company", education: "course", volunteering: "org", projects: "tech", certificates: "certified", languages: "level" };
const BULLET_KEY = { experience: "expdesc", education: "ach", volunteering: "desc", projects: "desc", certificates: "desc" };
const TAGS = new Set(["skills", "interests", "achievements"]);

// Text as a parser compares it: no formatting markers, one case, one kind of
// dash and quote, single spaces (PDF lines wrap anywhere), and no zero-width
// joiners (invisible, so a PDF's text often has none: Persian "مهارت‌ها").
// Digits of other scripts (Persian ۴۵, Arabic-Indic ٤٥, Devanagari ४५) count as 0 to 9, and
// the Arabic thousands and decimal marks as "," and ".", so a changed figure is seen in any script.
const DIGIT_ZEROS = [0x660, 0x6f0, 0x7c0, 0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66, 0xde6, 0xe50, 0xed0, 0xf20, 0x1040, 0x17e0, 0x1810];
const asciiDigits = (text) =>
  text.replace(/\p{Nd}|[\u066a-\u066c]/gu, (ch) => {
    const cp = ch.codePointAt(0);
    if (cp === 0x66a) return "%";
    if (cp === 0x66b) return ".";
    if (cp === 0x66c) return ",";
    const zero = DIGIT_ZEROS.find((z) => cp >= z && cp <= z + 9);
    return zero === undefined ? ch : String(cp - zero);
  });

// NFKC makes the compatibility forms one: full-width letters and digits, and the
// Kangxi radicals some PDF readers return for Chinese and Japanese (⼩ for 小).
export const flat = (text) =>
  asciiDigits(stripInline(String(text)).normalize("NFKC"))
    .replace(/[\u200b-\u200d\u2060\ufeff]/g, "")
    .toLowerCase()
    .replace(/[‘’‛]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[‐-―]/g, "-")
    .replace(/\s+/g, " ")
    .trim();

const prettyUrl = (v) => v.trim().replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
const lines = bulletLines;

// What the page should say, section by section, in print order.
export function expectedContent(resume) {
  const mode = getMode(resume.mode);
  const t = strings(resume.theme.language);
  const sections = [];
  for (const id of visibleSections(resume, mode)) {
    const custom = id.startsWith("custom-") ? resume.custom.find((c) => c.id === id) : null;
    if (TAGS.has(id)) {
      if (resume[id].length) sections.push({ id, heading: t[id], entries: [], tags: resume[id] });
      continue;
    }
    // Every entry the page prints, headed as the page heads it (entries.js): one typed without a
    // title prints under its company or course, and earlier roles at one company print as their
    // own items with the company (see ResumePreview), so a parser should find each as an entry.
    const all = custom ? custom.entries : resume[id];
    const kind = custom ? "custom" : id;
    const entries = (id === "experience" ? (all ?? []).flatMap((e) => [...(hasOwnText(e) ? [e] : []), ...present(e.roles).map((r) => ({ ...r, company: e.company }))]) : present(all))
      .map((e) => {
        const head = id === "languages" ? languageHead(e, t) : headOf(e, kind);
        // Typed without a title, the entry is headed by the line under it, which is then not printed twice.
        const titled = String(e[(custom ? CUSTOM_EDITOR : ENTRY_EDITORS[id]).titleKey] ?? "").trim() !== "";
        const under = e[ORG_KEY[id]] || "";
        const org = custom || id === "languages" ? head.org : !titled && head.title === under ? "" : under;
        return {
          title: head.title,
          org,
          dates: custom || ENTRY_DATES.has(id) ? [e.from, e.to ? t.end(e.to) : ""].filter(Boolean) : [],
          bullets: lines(custom ? e.desc : e[BULLET_KEY[id]]),
        };
      });
    if (entries.length) sections.push({ id, heading: custom ? custom.title.trim() || t.other : t[id], entries });
  }
  return sections;
}

// Dates a parser can't place. Date finders look for a four-digit year, so
// "03/22", "'22" or "Summer" alone are read as nothing. The end of a role
// ("Present", or its translation) is a word on purpose and isn't flagged,
// also as the last word of a longer translation ("الآن" for "حتى الآن").
const YEAR = /(?:^|\D)(?:13|14|19|20|25)\d{2}(?!\d)/; // also Persian (14xx) and Thai (25xx) years
// The word for "still going" in every page language, and in languages without a translated page:
// a person who writes in Japanese or Hindi types their own.
const ONGOING = new Set(
  [...Object.keys(LANGUAGES).map((l) => strings(l).present), "present", "current", "now", "ongoing", "至今", "现在", "現在", "目前", "今", "현재", "ปัจจุบัน", "वर्तमान", "अब तक", "आज तक", "сейчас", "по настоящее время", "σήμερα", "hoy", "aujourd'hui"].map((w) => flat(w))
);
export function undatedDates(resume) {
  const t = strings(resume.theme.language);
  const present = flat(t.end("Present"));
  const isPresent = (d) => flat(d) === present || present.endsWith(` ${flat(d)}`) || ONGOING.has(flat(d));
  const found = [];
  for (const s of expectedContent(resume)) {
    if (s.tags) continue;
    for (const e of s.entries) {
      for (const d of e.dates) if (!YEAR.test(flat(d)) && !isPresent(d)) found.push(`${s.heading}: "${d}"${e.title ? ` (${e.title})` : ""}`);
    }
  }
  return found;
}

// Links whose address the page doesn't print: the link icon beside a project or
// certificate, and [text](url) links whose text isn't the address.
const LINK_SECTIONS = { projects: "Projects", certificates: "Certificates" };
const MARKDOWN_LINK = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g;
const SKIP = new Set(["theme", "letter", "sections", "mode"]);
export function hiddenLinks(resume) {
  const found = [];
  for (const [id, where] of Object.entries(LINK_SECTIONS)) {
    for (const e of resume[id]) if (e.name && e.link.trim()) found.push({ where: `${where}: ${e.name}`, address: prettyUrl(e.link) });
  }
  const walk = (value, where) => {
    if (typeof value === "string") {
      for (const m of value.matchAll(MARKDOWN_LINK)) {
        const address = prettyUrl(m[2]);
        if (!flat(m[1]).includes(flat(address.split("/")[0]))) found.push({ where: `${where}: "${m[1].slice(0, 30)}"`, address });
      }
    } else if (Array.isArray(value)) value.forEach((v) => walk(v, where));
    else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) if (!SKIP.has(k)) walk(v, where);
  };
  for (const [k, v] of Object.entries(resume)) if (!SKIP.has(k)) walk(v, k === "info" ? "Summary" : k);
  return found;
}

const SPACE_UNSURE = /[\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Gurmukhi}\p{Script=Gujarati}\p{Script=Oriya}\p{Script=Tamil}\p{Script=Telugu}\p{Script=Kannada}\p{Script=Malayalam}\p{Script=Sinhala}\p{Script=Thai}]/u;
const check = (id, status, title, detail = "", fix = "") => ({ id, status, title, detail, fix });

// Renders the resume and checks the result.
export async function atsCheck(resume, options = {}) {
  const rendered = await render(resume);
  const { pages } = await extractText(rendered.pdf);
  const fonts = await listFonts(rendered.pdf);
  return analyze(resume, { pages, fonts, pageCount: rendered.pages, bytes: rendered.bytes, warnings: rendered.warnings }, options);
}

// The checks themselves, on already-extracted text: pure, so each failure can
// be tested without a browser.
export function analyze(resume, { pages, fonts, pageCount, bytes, warnings = [] }, { keywords = [] } = {}) {
  const rendered = { pages: pageCount };
  const raw = pages.join("\n");
  const text = flat(raw);
  // Indic and Thai scripts are drawn in pieces, so a PDF reader guesses spaces inside words: for
  // those, compare without spaces at all.
  const unspaced = text.replace(/\s+/g, "");
  // Where `want` first occurs in the text from `from`; for those scripts, a space may sit between any two letters.
  // A Persian half-space (U+200C) is drawn as a gap that readers may report as a space, so such words are loose too.
  const loose = (raw) => SPACE_UNSURE.test(raw) || /\u200c/.test(String(raw));
  const find = (value, from = 0) => {
    const want = flat(value);
    if (!loose(value)) return text.indexOf(want, from);
    const letters = [...want.replace(/\s+/g, "")].map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const found = new RegExp(letters.join("\\s*"), "u").exec(text.slice(from));
    return found ? from + found.index : -1;
  };
  const has = (value) => {
    if (!value) return false;
    const want = flat(value);
    return loose(value) ? unspaced.includes(want.replace(/\s+/g, "")) : text.includes(want);
  };
  const checks = [];

  // 1. Unreadable characters: the text layer has glyphs a parser can't map.
  const broken = raw.match(/[�-]/g);
  checks.push(
    broken
      ? check("characters", "fail", "Unreadable characters in the PDF text", `${broken.length} character(s) can't be read as text.`, "Avoid symbol fonts and pasted special characters.")
      : check("characters", "pass", "All text is readable")
  );

  // 1b. Letters with no font on this machine print as empty boxes, which the text layer can't show.
  for (const w of warnings) checks.push(check("glyphs", "fail", "Letters printed as empty boxes", w, "Install a font for that script, then check again."));

  // 2. Contact details: name and email must be readable; the rest if given.
  const info = resume.info;
  const contacts = [
    ["name", info.name],
    ["email", info.email],
    ["phone", info.contact],
    ["location", info.address],
    ["GitHub", info.github && prettyUrl(info.github)],
    ["LinkedIn", info.linkedin && prettyUrl(info.linkedin)],
    ["website", info.portfolio && prettyUrl(info.portfolio)],
  ].filter(([, v]) => v);
  const lostContacts = contacts.filter(([, v]) => !has(v)).map(([k]) => k);
  if (!info.name || !info.email) {
    checks.push(check("contact", "fail", "Name or email missing", "Recruiters and parsers need both.", "Add your name and email in the profile."));
  } else if (lostContacts.length) {
    checks.push(check("contact", "fail", "Contact details not readable", `Not found in the PDF text: ${lostContacts.join(", ")}.`, "Check these fields for unusual characters."));
  } else {
    checks.push(check("contact", "pass", "Contact details are readable", contacts.map(([k]) => k).join(", ")));
  }

  // 2b. Parsers take the first line of a resume to be the name (OpenResume's,
  //     and most commercial ones). Only a problem is reported.
  const first = raw.split("\n").find((l) => l.trim());
  const firstFlat = flat(first ?? "");
  const wantName = flat(resume.info.name);
  const nameFirst = SPACE_UNSURE.test(wantName) ? firstFlat.replace(/\s+/g, "").includes(wantName.replace(/\s+/g, "")) : firstFlat.includes(wantName);
  if (resume.info.name.trim() && first && !nameFirst) {
    checks.push(
      check("name-first", "warn", "The name isn't the first line", `The text starts with "${first.trim().slice(0, 60)}".`, "A parser usually reads the first line as the name. Look for a layout or content that prints something above it.")
    );
  }

  // 3. Section headings must read as words (letter-spacing can break them up).
  const sections = expectedContent(resume);
  const lostHeadings = sections.filter((s) => !has(s.heading)).map((s) => s.heading);
  checks.push(
    lostHeadings.length
      ? check("headings", "fail", "Section headings not readable", `Not found as words: ${lostHeadings.join(", ")}.`, "Parsers use headings to sort your content; report this as a template bug.")
      : check("headings", "pass", "Every section heading reads as a word", sections.map((s) => s.heading).join(", "))
  );

  // 4. Content survives: every title, organisation, date and bullet is in the text.
  //    A value that is there once spaces are ignored has a word split across
  //    two lines (one too long for its column): a warning of its own.
  const lost = [];
  const split = [];
  const solid = text.replace(/\s+/g, "");
  for (const s of sections) {
    const values = [...(s.tags ?? []), ...s.entries.flatMap((e) => [e.title, e.org, ...e.dates, ...e.bullets])];
    for (const value of values) {
      if (!value || has(value)) continue;
      const where = `${s.heading}: "${stripInline(value).slice(0, 60)}"`;
      (solid.includes(flat(value).replace(/\s+/g, "")) ? split : lost).push(where);
    }
  }
  checks.push(
    lost.length
      ? check("content", "fail", "Some content isn't in the PDF text", lost.slice(0, 8).join("\n") + (lost.length > 8 ? `\n…and ${lost.length - 8} more` : ""), "Look for unusual characters or a layout that hides text.")
      : check("content", "pass", "All content is in the PDF text")
  );
  if (split.length) {
    checks.push(
      check(
        "split",
        "warn",
        "A long word breaks across two lines",
        split.slice(0, 6).join("\n"),
        "The word is too long for its column, so parsers read it as two words. Shorten it or add a space or hyphen where it can break, or use a smaller text size or narrower margins."
      )
    );
  }

  // 4a. Dates: a parser reads a year, so every date should have one.
  const undated = undatedDates(resume);
  if (undated.length) {
    checks.push(
      check(
        "dates",
        "warn",
        undated.length === 1 ? "A date has no four-digit year" : `${undated.length} dates have no four-digit year`,
        undated.slice(0, 6).join("\n") + (undated.length > 6 ? `\n…and ${undated.length - 6} more` : ""),
        'Write the year in full ("Mar 2022", "Summer 2022", or "2022"): parsers look for a year to place a date.'
      )
    );
  }

  // 4b. Links: an address only a click can reach is lost to a parser and to a
  //     paper copy. The header prints its addresses; a project's or certificate's
  //     link is only an icon, and [text](url) shows the text, not the address.
  const hidden = hiddenLinks(resume).filter((l) => !has(l.address));
  if (hidden.length) {
    checks.push(
      check(
        "links",
        "warn",
        hidden.length === 1 ? "A link's address isn't in the PDF text" : `${hidden.length} links' addresses aren't in the PDF text`,
        hidden.slice(0, 6).map((l) => `${l.where}: ${l.address}`).join("\n") + (hidden.length > 6 ? `\n…and ${hidden.length - 6} more` : ""),
        "A parser reads the text, not the click target, and a printed copy loses it. Where it matters, write the address in the description or the link text (a short one, like github.com/you/project)."
      )
    );
  }

  // 4c. Colours: the name and headings (primary) and the rules and links
  //     (accent) must stay readable on white, on screen and on a grey photocopy.
  //     The built-in palettes pass; colours picked by hand or set in a file may not.
  const weak = weakColors(resume.theme);
  if (weak.length) {
    checks.push(
      check(
        "contrast",
        "warn",
        weak.length === 1 ? "A theme colour is weak on white" : "Theme colours are weak on white",
        weak.map((w) => `${w.which === "primary" ? "primary (name, headings)" : "secondary (rules, links)"} ${resume.theme[w.which]}: ${w.ratio} : 1, needs ${w.min} : 1`).join("\n"),
        `Use a darker colour: ${weak.map((w) => `${w.which} ${w.fix}`).join(", ")} keeps the hue and passes. Or pick one of the built-in palettes.`
      )
    );
  }

  // 5. Reading order: within each section, each entry's title comes before
  //    its bullets, and its bullets before the next entry.
  const disorder = [];
  for (const s of sections) {
    let cursor = find(s.heading);
    for (const e of s.entries) {
      for (const value of [e.title, ...e.bullets]) {
        const at = find(value, Math.max(cursor, 0));
        if (at === -1 && has(value)) disorder.push(`${s.heading}: "${stripInline(value).slice(0, 50)}" comes out of order`);
        if (at !== -1) cursor = at;
      }
    }
  }
  checks.push(
    disorder.length
      ? check("order", "fail", "Text comes out in the wrong order", disorder.slice(0, 6).join("\n"), "A parser may file bullets under the wrong job; report this as a template bug.")
      : check("order", "pass", "Text reads in the right order")
  );

  // 6. Length against the mode's norm (PRODUCT.md: students one page, others up to two).
  const mode = getMode(resume.mode);
  const maxPages = mode.id === "student" ? 1 : 2;
  checks.push(
    rendered.pages > maxPages
      ? check("length", "warn", `${rendered.pages} pages`, `${mode.label} resumes are usually at most ${maxPages === 1 ? "one page" : "two pages"}.`, "Cut older or weaker lines, or tighten spacing and margins.")
      : check("length", "pass", `${rendered.pages === 1 ? "1 page" : `${rendered.pages} pages`}`, `Within the ${mode.label} norm.`)
  );

  // 7. Fonts: the chosen font was embedded, not a substitute.
  const chosen = FONT_OPTIONS.find((f) => f.value === resume.theme.fontFamily) ?? FONT_OPTIONS[0];
  const want = chosen.value.replace(/ Variable$/, "").replace(/\s+/g, "").toLowerCase();
  const embedded = fonts.some((f) => f.toLowerCase().replace(/[^a-z0-9]/g, "").startsWith(want.replace(/[^a-z0-9]/g, "")));
  checks.push(
    embedded
      ? check("fonts", "pass", `${chosen.label} is embedded`)
      : check("fonts", "warn", `${chosen.label} isn't installed here; a substitute was used`, `Embedded: ${fonts.join(", ") || "none"}.`, "Pick a bundled font (Instrument Sans, IBM Plex Sans, Source Serif) so every machine prints the same.")
  );

  // 8. Layout and photo: not errors, but worth knowing.
  if (getTemplate(resume).layout === "two-column") {
    checks.push(check("layout", "info", "Two-column layout", "This one reads in order, but some older ATS still struggle with columns.", "For large companies' portals, a one-column template such as Label rail is the safest."));
  }
  if (info.photourl) {
    checks.push(check("photo", "info", "Has a photo", "Common in some countries, discouraged in others (US, UK).", "Remove it for applications where photos aren't expected."));
  }

  // 9. File size: a few systems cap what they read. Nothing here fails on size alone.
  if (Number.isFinite(bytes)) {
    const kb = Math.max(1, Math.round(bytes / 1000));
    const photoNote = info.photourl ? " The photo is most of the size; leaving it off makes the file much smaller." : "";
    checks.push(
      bytes > 2_500_000
        ? check("size", "warn", `File size ${(bytes / 1e6).toFixed(1)} MB`, `Greenhouse can't read files over 2.5 MB.${photoNote}`, "Use fewer pages or a smaller photo.")
        : bytes > 100_000
          ? check("size", "info", `File size ${kb} KB`, `Oracle Taleo's guide says a resume can't exceed 100 KB unless its administrator sets another size; Greenhouse reads files up to 2.5 MB. Most portals allow more.${photoNote}`, "Only worth acting on if a portal rejects the file: fewer pages or a lighter look make it smaller.")
          : check("size", "pass", `File size ${kb} KB`, "Under 100 KB, the smallest limit known.")
    );
  }

  // 10. Keywords from the job ad, if given.
  const wanted = keywords.map((k) => k.trim()).filter(Boolean);
  if (wanted.length) {
    const missing = wanted.filter((k) => !new RegExp(`(^|[^a-z0-9])${flat(k).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^a-z0-9])`).test(text));
    checks.push(
      missing.length
        ? check("keywords", "warn", `${wanted.length - missing.length} of ${wanted.length} keywords found`, `Missing: ${missing.join(", ")}.`, "Use the job ad's own words where they're true for you; never add a skill you don't have.")
        : check("keywords", "pass", `All ${wanted.length} keywords found`)
    );
  }

  const count = (status) => checks.filter((c) => c.status === status).length;
  return { ok: count("fail") === 0, pages: rendered.pages, summary: { fail: count("fail"), warn: count("warn"), pass: count("pass"), info: count("info") }, checks, fonts };
}
