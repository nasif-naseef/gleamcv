// The resume file format, described for people and agents. Built from the
// app's own model and the editor's own labels (dist/model.js), so it can't
// drift from what the editor accepts; test/format.test.js checks the parts
// written out here against the model.
import {
  BACKUP_FORMAT,
  CORE_SECTIONS,
  CUSTOM_EDITOR,
  DEFAULT_FONT,
  ENTRY_EDITORS,
  ENTRY_SECTIONS,
  FONT_OPTIONS,
  LANGUAGES,
  LETTER_FIELDS,
  MODES,
  LAYOUT_IDS,
  MODE_TEMPLATES,
  OPTIONAL_SECTIONS,
  PAGE_OPTIONS,
  PALETTE_NAMES,
  DEFAULT_PALETTE,
  TAG_SECTIONS,
  TEMPLATES,
  emptyResume,
} from "../dist/model.js";

// Profile fields, with the label the editor shows. (The editor keeps these in
// a React component, so they're restated here and checked by a test.)
export const INFO_DESCRIPTIONS = {
  name: "Name, e.g. Jane Doe",
  subtitle: "Headline: the role you want or hold, e.g. Senior Software Engineer",
  userdesc: "Summary: two or three sentences, 30–80 words",
  email: "Email",
  contact: "Phone",
  address: "Location, e.g. City, Country",
  github: "GitHub URL",
  linkedin: "LinkedIn URL",
  portfolio: "Website URL",
  photourl: "Photo as an embedded picture: a data:image/ URL (png, jpeg, webp or gif, base64); any other value, such as a web address, is cleared (usually left empty; the editor shrinks uploads)",
};

export const LETTER_DESCRIPTIONS = {
  date: "Date line; leave empty to print today's date",
  recipient: "Recipient, e.g. Alex Morgan, Hiring Manager",
  company: "Company",
  address: "Company address, one line per line",
  greeting: "Greeting, e.g. Dear Alex,",
  body: "The letter, paragraphs separated by blank lines; 200–400 words",
  closing: "Sign-off, e.g. Kind regards,",
};

const TAG_DESCRIPTIONS = {
  skills: "Skills, one short string each",
  achievements: "Achievements: awards, prizes, wins; one sentence each",
  interests: "Interests, one short string each",
};

const flatten = (fields) => fields.flatMap((f) => f.row ?? [f]);
const describeFields = (fields) =>
  Object.fromEntries(
    flatten(fields).map((f) => [
      f.key,
      [
        f.label,
        // Placeholders cut short with "…" make poor examples; leave them out.
        f.placeholder && !f.placeholder.includes("…") ? `e.g. ${f.placeholder.split("\n")[0]}` : "",
        f.present ? `"Present" for a current role` : "",
        f.options ? `one of: ${f.options.join(", ")} (in English; the page prints them in its language)` : "",
        f.help ?? "",
      ]
        .filter(Boolean)
        .join("; "),
    ])
  );

// The format as data: what each part holds and the values each option takes.
export function describeFormat() {
  const sections = Object.fromEntries(
    ENTRY_SECTIONS.map((id) => [
      id,
      { title: ENTRY_EDITORS[id].title, hint: ENTRY_EDITORS[id].hint, optional: OPTIONAL_SECTIONS.includes(id), fields: describeFields(ENTRY_EDITORS[id].fields) },
    ])
  );
  // Earlier roles at the same company (a promotion), under an experience entry.
  sections.experience.roles = {
    field: "roles",
    description:
      "Optional, experience only: earlier roles at the same company (a promotion), most recent first. The entry's own fields are the latest role. Each role prints as its own item with the company repeated, so parsers tie it to the employer. Leave it out for one role.",
    fields: describeFields(ENTRY_EDITORS.experience.roleFields),
  };
  return {
    file: `A JSON object: either { "format": "${BACKUP_FORMAT}", "version": 1, "name": "<label for this resume>", "resume": { ... } } or the resume object on its own.`,
    rules: [
      "Every value is a string unless shown otherwise. Missing fields are filled in empty; unknown fields are dropped (validate lists them).",
      "Multi-line fields: each line becomes a bullet point where the field says so; otherwise lines print as written.",
      "Inline formatting in descriptions and the summary: **bold**, *italic*, [link text](https://example.com).",
      "Dates are free text, printed as written (e.g. Mar 2021). Use \"Present\" for a current role.",
      "Order entries most recent first; the app prints them in array order.",
    ],
    mode: {
      field: "mode",
      default: "professional",
      options: Object.fromEntries(Object.values(MODES).map((m) => [m.id, `${m.label}: ${m.summary} Section order: ${m.order.join(", ")}.`])),
    },
    info: { field: "info", fields: INFO_DESCRIPTIONS },
    sections,
    tags: Object.fromEntries(TAG_SECTIONS.map((id) => [id, { optional: OPTIONAL_SECTIONS.includes(id), description: TAG_DESCRIPTIONS[id] }])),
    custom: {
      field: "custom",
      description: `${CUSTOM_EDITOR.hint} An array of { "id": "custom-<letters>", "title": "<section heading>", "entries": [ ... ] }.`,
      fields: describeFields(CUSTOM_EDITOR.fields),
    },
    arrangement: {
      field: "sections",
      core: CORE_SECTIONS,
      optional: OPTIONAL_SECTIONS,
      fields: {
        order: "null to follow the mode's order, or an array of section ids (custom ids included) in print order",
        hidden: "section ids that keep their content but don't print",
        newPage: "section ids that start on a new printed page; ignored for a side-column section in a two-column template (theme.template)",
        added: `optional sections switched on (${OPTIONAL_SECTIONS.join(", ")}); one with content is added automatically`,
      },
    },
    letter: { field: "letter", fields: LETTER_DESCRIPTIONS },
    theme: {
      field: "theme",
      options: {
        ...Object.fromEntries(Object.entries(PAGE_OPTIONS).map(([k, v]) => [k, v])),
        language: Object.keys(LANGUAGES),
        fontFamily: FONT_OPTIONS.map((f) => f.value),
      },
      defaults: { ...emptyResume().theme, palette: undefined },
      notes: [
        `template: the printed look, separate from the mode. "auto" prints the mode's default. The layouts: ${LAYOUT_IDS.map((id) => `${id} (${TEMPLATES[id].label}): ${TEMPLATES[id].summary}`).join(" ")} Every other template id is a world: a named look on one of those layouts with its own colours and fonts (list_templates gives each one's layout and description). Recommended per mode, default first: ${Object.entries(MODE_TEMPLATES).map(([m, ids]) => `${m}: ${ids.join(", ")}`).join("; ")}.`,
        "size: text size (small, medium, large). spacing: space between sections. margins: page side margins.",
        "paper: the sheet, a4 (210 × 297 mm, the default) or letter (US Letter, 8.5 × 11 in). It is the resume's own, not part of a template's look, so it stays when the template changes. A resume made in the editor starts on Letter where Letter is the usual paper (the US, Canada, Mexico and parts of Latin America and the Philippines) and on A4 elsewhere.",
        "language: the printed page's headings and fixed words (en, de, fr, es, pt, nl, it, ar, he, fa; ar, he and fa print right to left); the content stays as written.",
        `primary and secondary: colours for headings and accents, as #rgb, #rrggbb or rgb(r, g, b); any other value (a colour name, hsl, url()) is ignored and the template's own colour shows. Palettes: ${PALETTE_NAMES.map((n, i) => `${n} (${DEFAULT_PALETTE[i].join(", ")})`).join("; ")}.`,
        `fontFamily default: ${DEFAULT_FONT}.`,
        "Each template has its own look: colours, font, size, spacing, margins, header alignment and photo. A file whose theme sets none of those wears its template's look, so to restyle, set only theme.template and let it bring its look; set a style field only to change that one thing.",
        "For ideas, the deal_styles tool deals a hand of whole looks from a seed (the seed's roll, Shortlist's pick, two challengers and the usual), re-rolls it the same, safer or bolder with a plain-words steer (keep the seed out of what you show the person), and apply_style puts the picked one on, as it is or with a change.",
        "styledFor: the template the style fields belong to. styles: { templateId: {changed fields} }, the person's changes to other templates' looks, put back when that template is chosen again. Shortlist keeps both. When you change the template in a file, its look comes with it and the old fields are kept for the old template; to set the template and style fields together, set styledFor to the new template too.",
      ],
    },
  };
}

// The same, as Markdown: what `shortlist-resume format` prints, and what the
// skills point agents to before they write a resume file.
export function formatGuide() {
  const f = describeFormat();
  const list = (obj) => Object.entries(obj).map(([k, v]) => `  - \`${k}\`: ${v}`).join("\n");
  const out = [
    "# The Shortlist resume file",
    "",
    f.file,
    "",
    ...f.rules.map((r) => `- ${r}`),
    "",
    "## mode",
    "",
    list(f.mode.options).replace(/^ {2}/gm, ""),
    "",
    "## info (the header)",
    "",
    list(f.info.fields).replace(/^ {2}/gm, ""),
    "",
    "## Entry sections (arrays of objects)",
    "",
  ];
  for (const [id, s] of Object.entries(f.sections)) {
    out.push(`- \`${id}\`${s.optional ? " (optional)" : ""}: ${s.hint}`, list(s.fields));
    if (s.roles) out.push(`  - \`${s.roles.field}\`: ${s.roles.description} An array of objects with:`, list(s.roles.fields).replace(/^/gm, "  "));
  }
  out.push("", "## Tag sections (arrays of strings)", "");
  for (const [id, t] of Object.entries(f.tags)) out.push(`- \`${id}\`${t.optional ? " (optional)" : ""}: ${t.description}`);
  out.push("", "## custom", "", f.custom.description, "", "Entry fields:", list(f.custom.fields).replace(/^ {2}/gm, ""));
  out.push("", "## sections (arrangement)", "", list(f.arrangement.fields).replace(/^ {2}/gm, ""));
  out.push("", "## letter (the cover letter)", "", list(f.letter.fields).replace(/^ {2}/gm, ""));
  out.push("", "## theme (the look)", "");
  for (const [k, v] of Object.entries(f.theme.options)) out.push(`- \`${k}\`: ${v.join(" | ")}`);
  out.push("", ...f.theme.notes.map((n) => `- ${n}`), "");
  return out.join("\n");
}
