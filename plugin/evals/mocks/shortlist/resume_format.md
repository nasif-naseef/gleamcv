---
type: fixed
---

# The Shortlist resume file

A JSON object: either { "format": "shortlist", "version": 1, "name": "<label for this resume>", "resume": { ... } } or the resume object on its own.

- Every value is a string unless shown otherwise. Missing fields are filled in empty; unknown fields are dropped (validate lists them).
- Multi-line fields: each line becomes a bullet point where the field says so; otherwise lines print as written.
- Inline formatting in descriptions and the summary: **bold**, *italic*, [link text](https://example.com).
- Dates are free text, printed as written (e.g. Mar 2021). Use "Present" for a current role.
- Order entries most recent first; the app prints them in array order.

## mode

- `student`: Student: Education and projects first, for a first job or internship. Section order: education, projects, skills, experience, achievements, certificates.
- `professional`: Professional: Experience first in a single column that applicant-tracking systems read cleanly. Section order: experience, skills, education, certificates, achievements, projects.
- `developer`: Developer: Projects and skills up front in two columns, with your GitHub prominent. Section order: projects, skills, experience, education, certificates, achievements.

## info (the header)

- `name`: Name, e.g. Jane Doe
- `subtitle`: Headline: the role you want or hold, e.g. Senior Software Engineer
- `userdesc`: Summary: two or three sentences, 30–80 words
- `email`: Email
- `contact`: Phone
- `address`: Location, e.g. City, Country
- `github`: GitHub URL
- `linkedin`: LinkedIn URL
- `portfolio`: Website URL
- `photourl`: Photo as an embedded picture: a data:image/ URL (png, jpeg, webp or gif, base64); any other value, such as a web address, is cleared (usually left empty; the editor shrinks uploads)

## Entry sections (arrays of objects)

- `experience`: Roles you've held, most recent first.
  - `postname`: Job title; e.g. Senior Product Designer
  - `company`: Company; e.g. Acme Inc.
  - `from`: From; e.g. Jan 2021
  - `to`: To; e.g. Mar 2024; "Present" for a current role
  - `expdesc`: What you did; Each line becomes a bullet point.
  - `roles`: Optional, experience only: earlier roles at the same company (a promotion), most recent first. The entry's own fields are the latest role. Each role prints as its own item with the company repeated, so parsers tie it to the employer. Leave it out for one role. An array of objects with:
    - `postname`: Job title; e.g. Product Designer
    - `from`: From; e.g. Jun 2018
    - `to`: To; e.g. Jan 2021
    - `expdesc`: What you did; Each line becomes a bullet point.
- `education`: Degrees, courses and schools.
  - `school`: School; e.g. State University
  - `course`: Course; e.g. BSc Computer Science
  - `from`: From; e.g. Sep 2016
  - `to`: To; e.g. Jun 2020; "Present" for a current role
  - `ach`: Highlights; Each line becomes a bullet point.
- `projects`: Things you've built. Add a link so people can see them.
  - `name`: Name; e.g. Resume Builder
  - `link`: Link; e.g. https://github.com/you/project
  - `tech`: Tech used; e.g. React, Vite, Node
  - `desc`: Description; e.g. What it does and why it matters.
- `certificates`: Certifications and licences.
  - `name`: Name; e.g. AWS Certified Developer
  - `link`: Link
  - `certified`: Certified by; e.g. Amazon Web Services
  - `desc`: Description; e.g. Associate level, 2024.
- `languages` (optional): Languages you speak, and how well.
  - `name`: Language; e.g. Spanish
  - `level`: Level; e.g. Fluent; one of: Native, Fluent, Professional, Conversational, Basic (in English; the page prints them in its language)
- `volunteering` (optional): Unpaid roles, causes and community work.
  - `role`: Role; e.g. Mentor
  - `org`: Organisation; e.g. Code Club
  - `from`: From; e.g. Jan 2022
  - `to`: To; e.g. Dec 2023; "Present" for a current role
  - `desc`: What you did; Each line becomes a bullet point.
- `references` (optional): People who can vouch for you. Ask them first.
  - `name`: Name; e.g. Alex Morgan
  - `relation`: Role and company; e.g. Engineering Manager, Acme Inc.
  - `email`: Email; e.g. alex@example.com
  - `phone`: Phone; e.g. +1 555 0100

## Tag sections (arrays of strings)

- `skills`: Skills, one short string each
- `achievements`: Achievements: awards, prizes, wins; one sentence each
- `interests` (optional): Interests, one short string each

## custom

Anything that doesn't fit elsewhere: publications, talks, courses, patents. An array of { "id": "custom-<letters>", "title": "<section heading>", "entries": [ ... ] }.

Entry fields:
- `title`: Title; e.g. Designing calm interfaces
- `subtitle`: Subtitle; e.g. Talk at FrontendConf
- `from`: From; e.g. 2024
- `to`: To; "Present" for a current role
- `desc`: Details; e.g. One line per point.; Each line becomes a bullet point.

## sections (arrangement)

- `order`: null to follow the mode's order, or an array of section ids (custom ids included) in print order
- `hidden`: section ids that keep their content but don't print
- `newPage`: section ids that start on a new printed page; ignored for a side-column section in a two-column template (theme.template)
- `added`: optional sections switched on (languages, volunteering, interests, references); one with content is added automatically

## letter (the cover letter)

- `date`: Date line; leave empty to print today's date
- `recipient`: Recipient, e.g. Alex Morgan, Hiring Manager
- `company`: Company
- `address`: Company address, one line per line
- `greeting`: Greeting, e.g. Dear Alex,
- `body`: The letter, paragraphs separated by blank lines; 200–400 words
- `closing`: Sign-off, e.g. Kind regards,

## theme (the look)

- `template`: auto | card | rail | columns | timetable | label | steno | classic | banner | ledger | boxed | accent | sidebar | postcard | seed-packet | library-card | bakery-box | name-badge | swim-pass | recipe-card | museum-ticket | field-notes | annual-report | hymn-book | lab-notebook | medicine-leaflet | gallery-guide | dictionary | ships-log | blueprint | spec-sheet | circuit-board | broadsheet | metro-map | field-guide | patent | weather-report | ferry-timetable | departure-board | bus-route | tide-table | race-card | concert-programme | trail-sign | school-timetable | auction-catalogue | botanic-garden | wine-label | poetry-book | theatre-programme | archive-box | letterpress | white-cube | court-notes | reporters-notebook | stock-ledger | carbon-copy | shorthand-pad | lecture-notes | job-card | prep-list | law-firm | university-letter | bank-statement | embassy-note | plain-office | board-memo | diploma | civil-service | festival-poster | ferry-ticket | team-jersey | fruit-crate | park-ranger | jazz-record | pitch-deck | postage-stamp | invoice | shipping-manifest | scorecard | lab-report | tax-form | almanac | railway-ledger | account-book | packing-crate | specimen-drawer | tackle-box | patchwork | type-case | shop-window | stamp-album | filing-cabinet | tailors-label | grand-hotel | design-studio | observatory | coffee-roaster | cider-label | harbour-chart | violin-case | passport | cookbook | game-manual | garden-planner | boarding-pass | encyclopedia | clinic-card | record-sleeve | quiet | masthead | margin | band | route | headline | alder | archive | atlas | bench | binder | birch | brief | cedar | chapter | compass | cloister | daybook | docket | dossier | eaves | edition | elm | field | frame | gazette | glade | ground | harbour | hearth | heron | beacon | cairn | dock | ashlar | fennel | hallmark | gantry | hedge | foundry | inset | ink | joint | journal | keel | kite | log | lantern | ladder | lattice | loop | marker | mosaic | mast | meadow | notch | needle | nook | orbit | oak | outline | panel | pillar | pebble | pivot | prism | parcel | pier | pulse | pane | perch | plate | prow | quote | slab | tower | stencil | zenith | verso | quarter | tile | ticker | spine | stripe | snap | reel | rack | initial | tabloid | sprint | scale | wire | vault | ruler | swatch | strip | tape | title | trim | volume | zine | slate | spot | stair | ribbon | twin | stamp | totem
- `size`: medium | small | large
- `spacing`: normal | compact | relaxed
- `margins`: normal | narrow | wide
- `align`: left | center
- `photo`: auto | round | square | hidden
- `language`: en | de | fr | es | pt | nl | it | ar | he | fa
- `paper`: a4 | letter
- `fontFamily`: Instrument Sans Variable | IBM Plex Sans | Source Serif 4 Variable | Georgia | Arial | IBM Plex Serif | Literata Variable | EB Garamond Variable | Public Sans Variable | Atkinson Hyperlegible | Libre Franklin Variable | Work Sans Variable | Archivo Variable

- template: the printed look, separate from the mode. "auto" prints the mode's default. The layouts: card (Soft card): A tinted header card, round markers and chips. Friendly for a short first resume. rail (Label rail): One quiet column with section labels in a narrow left rail and hairlines between sections. columns (Two columns): Main work on the left, skills and education in a narrow right column. timetable (Timetable): Dates in a bold column on the left, with a line joining each job like stops on a route. label (Wall label): Each job set like the label beside a painting: wide margins, calm and roomy. steno (Steno pad): Short notes in a narrow left column, the full story of each job on the right. classic (Classic): The standard resume: name centred in capitals, ruled headings, dates on the right. banner (Banner): Your name on a band of colour across the top, contacts on a tinted strip under it. ledger (Ledger): Contacts in ruled cells and each section under a solid title bar. Orderly and dense. boxed (Boxed): Each section in a thin outlined box with its name set into the top edge. accent (Accent): A centred name with the surname in bold, headings that run into a rule, dates in colour. sidebar (Sidebar): Skills and education in a tinted panel on the left, your experience on the right. Every other template id is a world: a named look on one of those layouts with its own colours and fonts (list_templates gives each one's layout and description). Recommended per mode, default first: student: card, timetable, boxed, banner, classic, rail; professional: rail, classic, accent, label, ledger, timetable, steno; developer: columns, steno, sidebar, banner, timetable, rail.
- size: text size (small, medium, large). spacing: space between sections. margins: page side margins.
- paper: the sheet, a4 (210 × 297 mm, the default) or letter (US Letter, 8.5 × 11 in). It is the resume's own, not part of a template's look, so it stays when the template changes. A resume made in the editor starts on Letter where Letter is the usual paper (the US, Canada, Mexico and parts of Latin America and the Philippines) and on A4 elsewhere.
- language: the printed page's headings and fixed words (en, de, fr, es, pt, nl, it, ar, he, fa; ar, he and fa print right to left); the content stays as written.
- primary and secondary: colours for headings and accents, as #rgb, #rrggbb or rgb(r, g, b); any other value (a colour name, hsl, url()) is ignored and the template's own colour shows. Palettes: Harbour (#34678c, rgb(242, 100, 100)); Evergreen (#2b273f, #2f9e44); Ink & olive (#1f1d1a, #8a7d12); Lagoon (#00797a, #d9730d); Periwinkle (#4658b2, #4a8bb0); Slate teal (#264653, #2a9d8f); Saddle (#8f4f16, #b9772d); Navy & red (#003049, #d62828); Claret (#8c2f39, #b23a48).
- fontFamily default: Instrument Sans Variable.
- Each template has its own look: colours, font, size, spacing, margins, header alignment and photo. A file whose theme sets none of those wears its template's look, so to restyle, set only theme.template and let it bring its look; set a style field only to change that one thing.
- For ideas, the deal_styles tool deals a hand of whole looks from a seed (the seed's roll, Shortlist's pick, two challengers and the usual), re-rolls it the same, safer or bolder with a plain-words steer (keep the seed out of what you show the person), and apply_style puts the picked one on, as it is or with a change.
- styledFor: the template the style fields belong to. styles: { templateId: {changed fields} }, the person's changes to other templates' looks, put back when that template is chosen again. Shortlist keeps both. When you change the template in a file, its look comes with it and the old fields are kept for the old template; to set the template and style fields together, set styledFor to the new template too.
