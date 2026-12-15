// Worlds: named looks, each drawn from one real object (a ferry timetable, a
// library card, a wine label). A world is a whole look on one of the layouts
// in templates.js: its colours, a body font, often a second font for the name
// and headings, and its spacing, set together so the page reads as that object.
// Style ideas deals worlds from a seed (deal.js), and the gallery shows them
// all. A world is a template like any other: its id goes in theme.template,
// and a person's changes to it are kept per world (styles.js).
//
// Every world prints on white paper, keeps its text colour at 4.5:1 and its
// accent at 3:1 on the page (for colour-blind readers too; worlds.test.js
// checks), and uses one of the bundled fonts, so the PDF matches the preview.

// [id, layout, label, thesis, primary, secondary, body font, heading font, page options]
// Page options: s spacing (c compact, r relaxed), z size (s small, l large),
// m margins (n narrow, w wide), a align (c centre).
const F = {
  inst: "Instrument Sans Variable",
  plex: "IBM Plex Sans",
  plexSerif: "IBM Plex Serif",
  source: "Source Serif 4 Variable",
  georgia: "Georgia",
  arial: "Arial",
  literata: "Literata Variable",
  garamond: "EB Garamond Variable",
  public: "Public Sans Variable",
  atkinson: "Atkinson Hyperlegible",
  franklin: "Libre Franklin Variable",
  work: "Work Sans Variable",
  archivo: "Archivo Variable",
};

const ROWS = [
  // Soft card: a tinted header card, round markers and chips.
  ["postcard", "card", "Postcard", "Like a holiday postcard: a sunny header and round stamps for your skills.", "#6e3510", "#c8701f", F.work, F.literata, ""],
  ["seed-packet", "card", "Seed packet", "Like a packet of garden seeds: a leafy header and small neat tags.", "#2c5527", "#5c8a33", F.public, F.garamond, ""],
  ["library-card", "card", "Library card", "Like a library borrowing card: a pale blue header and tidy typed details.", "#1f3f66", "#4677ad", F.plex, F.plexSerif, ""],
  ["bakery-box", "card", "Bakery box", "Like a ribbon-tied box from a bakery: a soft pink header and warm brown type.", "#6b2f3a", "#b8506a", F.franklin, F.literata, ""],
  ["name-badge", "card", "Name badge", "Like a conference name badge: your name large on a bright header.", "#18306b", "#2f68cc", F.archivo, F.archivo, "s:c"],
  ["swim-pass", "card", "Swim pass", "Like a summer pool pass: a cool teal header and round markers.", "#0f4c52", "#178f95", F.atkinson, F.atkinson, ""],
  ["recipe-card", "card", "Recipe card", "Like a recipe card from a kitchen drawer, written out in tidy print.", "#55371a", "#a95f1c", F.georgia, F.georgia, ""],
  ["museum-ticket", "card", "Museum ticket", "Like a museum entry ticket: a plum header and small round stamps.", "#4a2350", "#934793", F.inst, F.source, ""],

  // Label rail: one column, section labels in a narrow left rail.
  ["field-notes", "rail", "Field notes", "Like a naturalist's notebook: labels in the margin, notes beside them.", "#2d3b2a", "#5f8546", F.plex, F.plexSerif, ""],
  ["annual-report", "rail", "Annual report", "Like a company's annual report: calm navy labels and long hairlines.", "#14284a", "#36689e", F.franklin, F.franklin, "s:r"],
  ["hymn-book", "rail", "Hymn book", "Like a hymn book: titles in the margin, verses set beside them.", "#3a1f1f", "#8a3b2e", F.garamond, F.garamond, ""],
  ["lab-notebook", "rail", "Lab notebook", "Like a lab notebook: dated entries, exact labels and plain blue rules.", "#1d3557", "#3f7192", F.public, F.public, "s:c"],
  ["medicine-leaflet", "rail", "Medicine leaflet", "Like the leaflet folded inside a medicine box: clear labels, plain and exact.", "#003a5c", "#006ea3", F.atkinson, F.atkinson, "s:c"],
  ["gallery-guide", "rail", "Gallery guide", "Like a printed gallery guide: quiet labels and one red-brown accent.", "#2b2b2b", "#b0432a", F.work, F.literata, ""],
  ["dictionary", "rail", "Dictionary", "Like a dictionary page: headwords in the margin, definitions beside them.", "#1a1a1a", "#7a5c12", F.literata, F.literata, "s:c"],
  ["ships-log", "rail", "Ship's log", "Like a ship's log book: dark ink with brass-coloured rules.", "#23314a", "#86691c", F.plexSerif, F.plexSerif, ""],

  // Two columns: main work left, reference material right.
  ["blueprint", "columns", "Blueprint", "Like an architect's plan: deep blue lines and a tidy notes column.", "#0b3a75", "#2a68c4", F.plex, F.plex, ""],
  ["spec-sheet", "columns", "Spec sheet", "Like a product spec sheet: the story on the left, the figures on the right.", "#222222", "#bd4f0e", F.archivo, F.archivo, "s:c"],
  ["circuit-board", "columns", "Circuit board", "Like the printing on a circuit board: green, small and exact.", "#0f4d3a", "#2b8352", F.public, F.public, ""],
  ["broadsheet", "columns", "Broadsheet", "Like a newspaper's front page: a strong headline and a narrow side column.", "#111111", "#8b1a1a", F.literata, F.franklin, ""],
  ["metro-map", "columns", "Metro map", "Like a metro map: one bold line colour and every stop neatly named.", "#26265f", "#d93a2e", F.work, F.work, ""],
  ["field-guide", "columns", "Field guide", "Like a bird field guide: an earthy palette and notes beside each entry.", "#3b4a2a", "#86692b", F.source, F.source, ""],
  ["patent", "columns", "Patent", "Like a patent document: plain serif text and numbered notes in the margin.", "#1f1f1f", "#5a5a5a", F.plexSerif, F.plexSerif, "s:c"],
  ["weather-report", "columns", "Weather report", "Like a printed weather report: clear blues and figures down the side.", "#0d3b66", "#1d80b3", F.public, F.public, ""],

  // Timetable: dates in a bold column, a line joining each job.
  ["ferry-timetable", "timetable", "Ferry timetable", "Like a harbour ferry timetable: sea blue, each crossing in order.", "#0b3d5c", "#1a8199", F.work, F.work, ""],
  ["departure-board", "timetable", "Departure board", "Like an airport departures board: big bold dates, each stop in turn.", "#1a1a1a", "#a06f00", F.archivo, F.archivo, ""],
  ["bus-route", "timetable", "Bus route", "Like the route map on a bus stop: green line, every stop marked.", "#1b4332", "#2d6a4f", F.public, F.public, ""],
  ["tide-table", "timetable", "Tide table", "Like a printed tide table: grey-blue, calm and exact.", "#123c4a", "#367584", F.source, F.source, ""],
  ["race-card", "timetable", "Race card", "Like a racecourse card: warm browns and the times in bold.", "#3d1f0e", "#9c4f2b", F.franklin, F.franklin, ""],
  ["concert-programme", "timetable", "Concert programme", "Like a concert programme: each piece in order, set in a fine serif.", "#2a1846", "#744b98", F.garamond, F.garamond, ""],
  ["trail-sign", "timetable", "Trail sign", "Like the signpost at a mountain hut: each stop on the path with its date.", "#2f3e2a", "#b8372a", F.atkinson, F.atkinson, ""],
  ["school-timetable", "timetable", "School timetable", "Like a school timetable on the classroom wall: blue with mustard dates.", "#1f3b70", "#9a7008", F.inst, F.inst, ""],

  // Wall label: roomy, calm, each job like the label beside a painting.
  ["auction-catalogue", "label", "Auction catalogue", "Like an auction catalogue: fine serif type and a gold-brown accent.", "#2a1f14", "#86662a", F.garamond, F.garamond, "s:c"],
  ["botanic-garden", "label", "Botanic garden", "Like the plant labels in a botanic garden: deep green and roomy.", "#23402b", "#4a7836", F.literata, F.literata, "s:c"],
  ["wine-label", "label", "Wine label", "Like a good wine label: a deep red, a classic serif and plenty of air.", "#4a1020", "#8f2a3a", F.source, F.garamond, "s:c"],
  ["poetry-book", "label", "Poetry book", "Like a slim book of poems: grey on white, set with care.", "#222222", "#5c5c5c", F.literata, F.literata, "s:c"],
  ["theatre-programme", "label", "Theatre programme", "Like a theatre programme: a night-blue page and a wine-coloured accent.", "#1d1d3a", "#8a2b5a", F.plexSerif, F.plexSerif, "s:c"],
  ["archive-box", "label", "Archive box", "Like the label on an archive box: brown card and plain type.", "#3b3326", "#7a6440", F.plex, F.plexSerif, "s:c"],
  ["letterpress", "label", "Letterpress", "Like a letterpress card: dark blue ink with one rust-red line.", "#1a2a3a", "#ab4729", F.georgia, F.georgia, "s:c"],
  ["white-cube", "label", "White cube", "Like the wall text in a modern gallery: black, grey and nothing extra.", "#111111", "#666666", F.public, F.public, "s:c"],

  // Steno pad: short notes in a narrow left column, the story on the right.
  ["court-notes", "steno", "Court notes", "Like a court reporter's notes: blue-grey and orderly.", "#1e2a3a", "#4a6a8a", F.plexSerif, F.plexSerif, ""],
  ["reporters-notebook", "steno", "Reporter's notebook", "Like a reporter's notebook: black ink with red underlines.", "#1a1a1a", "#b8382b", F.franklin, F.franklin, ""],
  ["stock-ledger", "steno", "Stock ledger", "Like a stock ledger: green ink, tight and tidy.", "#0e3b2e", "#1e7357", F.plex, F.plex, "s:c"],
  ["carbon-copy", "steno", "Carbon copy", "Like a carbon copy: blue type, crisp and even.", "#1c2b5a", "#3b5ab0", F.atkinson, F.atkinson, ""],
  ["shorthand-pad", "steno", "Shorthand pad", "Like a shorthand pad: warm ochre lines and quick notes.", "#4a3a10", "#8a6d1c", F.work, F.work, ""],
  ["lecture-notes", "steno", "Lecture notes", "Like neat lecture notes: violet headings and a calm serif.", "#2c2c54", "#6352b5", F.literata, F.literata, ""],
  ["job-card", "steno", "Workshop job card", "Like a workshop job card: dark grey with one safety-orange line.", "#2b2b2b", "#c7430d", F.archivo, F.archivo, "s:c"],
  ["prep-list", "steno", "Prep list", "Like a chef's prep list: brown ink and each task in order.", "#3a2a1a", "#9b4f1f", F.public, F.public, ""],

  // Classic: the standard resume, name centred, ruled headings.
  ["law-firm", "classic", "Law firm", "Like a law firm's letter: black and grey in a fine serif.", "#1a1a1a", "#4a4a4a", F.garamond, F.garamond, "a:c"],
  ["university-letter", "classic", "University letter", "Like a letter from a university: dark blue and formal.", "#002147", "#436583", F.source, F.source, "a:c"],
  ["bank-statement", "classic", "Bank statement", "Like a bank statement: navy, plain and easy to scan.", "#0a2a4a", "#2a5a8a", F.franklin, F.franklin, "a:c"],
  ["embassy-note", "classic", "Embassy note", "Like a note from an embassy: aubergine ink and formal type.", "#2a1f3a", "#664784", F.plexSerif, F.plexSerif, "a:c"],
  ["plain-office", "classic", "Plain office", "The plain office resume: black, grey and a font every computer has.", "#222222", "#555555", F.arial, F.arial, "a:c"],
  ["board-memo", "classic", "Board memo", "Like a memo to the board: dark green and businesslike.", "#1d3b2a", "#3a6b4a", F.public, F.public, "a:c"],
  ["diploma", "classic", "Diploma", "Like a diploma: dark brown ink and a fine serif.", "#3a2a10", "#7f611a", F.garamond, F.garamond, "a:c"],
  ["civil-service", "classic", "Civil service", "Like a government form: plain blue type, made to be read by anyone.", "#003078", "#1d6fb5", F.atkinson, F.atkinson, ""],

  // Banner: your name on a band of colour across the top.
  ["festival-poster", "banner", "Festival poster", "Like a summer festival poster: a deep magenta band and bold type.", "#5a1a6a", "#a83f8c", F.archivo, F.archivo, ""],
  ["ferry-ticket", "banner", "Ferry ticket", "Like a ferry ticket: a bright blue band and clear type.", "#00406a", "#0a74ad", F.work, F.work, ""],
  ["team-jersey", "banner", "Team jersey", "Like a team jersey: a strong red band and your name across it.", "#7f0f1e", "#bd372b", F.franklin, F.franklin, ""],
  ["fruit-crate", "banner", "Fruit crate", "Like the label on a fruit crate: orange and brown, warm and bold.", "#733600", "#c4650f", F.public, F.literata, ""],
  ["park-ranger", "banner", "Park ranger", "Like a park ranger's badge: forest green and steady type.", "#1f3d2a", "#3a7a4a", F.atkinson, F.atkinson, ""],
  ["jazz-record", "banner", "Jazz record", "Like a jazz record sleeve: midnight blue with a red accent.", "#1a1a40", "#bd3729", F.inst, F.literata, ""],
  ["pitch-deck", "banner", "Pitch deck", "Like the first slide of a pitch: a clean blue band and sharp type.", "#1e2a3a", "#2a68c4", F.inst, F.inst, ""],
  ["postage-stamp", "banner", "Postage stamp", "Like an old postage stamp: brick red and a fine serif.", "#6a1b1b", "#ad3636", F.plexSerif, F.plexSerif, ""],

  // Ledger: ruled contact cells, each section under a title bar.
  ["invoice", "ledger", "Invoice", "Like a clean invoice: grey-blue bars and ruled cells.", "#1f2a3a", "#4a6a8a", F.plex, F.plex, "s:c"],
  ["shipping-manifest", "ledger", "Shipping manifest", "Like a shipping manifest: rust bars and dense rows.", "#3a2a10", "#9c6218", F.archivo, F.archivo, "s:c"],
  ["scorecard", "ledger", "Scorecard", "Like a cricket scorecard: green bars and neat figures.", "#1d3a2a", "#2e7a4a", F.public, F.public, "s:c"],
  ["lab-report", "ledger", "Lab report", "Like a lab report: blue section bars and clear results.", "#102a4a", "#2a69ab", F.atkinson, F.atkinson, "s:c"],
  ["tax-form", "ledger", "Tax form", "Like a tax form: black bars, grey rules, nothing missed.", "#2a2a2a", "#555555", F.franklin, F.franklin, "s:c"],
  ["almanac", "ledger", "Almanac", "Like a farmer's almanac: brown bars and an old-style serif.", "#3a2a1a", "#865728", F.literata, F.literata, "s:c"],
  ["railway-ledger", "ledger", "Railway ledger", "Like a railway company's ledger: navy with red title bars.", "#1a1a3a", "#a0281e", F.plexSerif, F.plexSerif, "s:c"],
  ["account-book", "ledger", "Account book", "Like an account book: green ink with red ruled bars.", "#0e3b2e", "#a0281e", F.source, F.source, "s:c"],

  // Boxed: each section in an outlined box with its name in the top edge.
  ["packing-crate", "boxed", "Packing crate", "Like a stencilled packing crate: brown boxes and sturdy type.", "#3a2a14", "#86662a", F.archivo, F.archivo, ""],
  ["specimen-drawer", "boxed", "Specimen drawer", "Like a museum specimen drawer: each find in its own labelled box.", "#1f3a2a", "#4a7a5a", F.plexSerif, F.plexSerif, ""],
  ["tackle-box", "boxed", "Tackle box", "Like a tackle box: sea blue trays, everything in its place.", "#12364a", "#2a7695", F.public, F.public, ""],
  ["patchwork", "boxed", "Patchwork", "Like a patchwork quilt: berry-red squares stitched together.", "#5a1a2a", "#a03a5a", F.work, F.work, ""],
  ["type-case", "boxed", "Type case", "Like a printer's type case: dark wood and a rust-red edge.", "#2a2a2a", "#ad481a", F.franklin, F.garamond, ""],
  ["shop-window", "boxed", "Shop window", "Like a tidy shop window: each item framed in clear blue.", "#00406a", "#1a74ab", F.inst, F.inst, ""],
  ["stamp-album", "boxed", "Stamp album", "Like a stamp album: violet frames and a bookish serif.", "#3a1f4a", "#76479a", F.literata, F.literata, ""],
  ["filing-cabinet", "boxed", "Filing cabinet", "Like a filing cabinet: slate grey drawers, clearly labelled.", "#253041", "#5a6b80", F.atkinson, F.atkinson, ""],

  // Accent: a centred name, headings that run into a rule, dates in colour.
  ["tailors-label", "accent", "Tailor's label", "Like the label sewn into a good suit: black with a red thread.", "#1a1a1a", "#a0281e", F.franklin, F.garamond, ""],
  ["grand-hotel", "accent", "Grand hotel", "Like a grand hotel's letterhead: navy and old gold.", "#1a2a4a", "#8a6a14", F.garamond, F.garamond, ""],
  ["design-studio", "accent", "Design studio", "Like a design studio's card: black type and one vivid orange.", "#111111", "#c4401a", F.work, F.work, ""],
  ["observatory", "accent", "Observatory", "Like an observatory star chart: night blue with a violet accent.", "#14204a", "#4a5ab0", F.plex, F.plexSerif, ""],
  ["coffee-roaster", "accent", "Coffee roaster", "Like a coffee roaster's bag: dark roast brown and a copper accent.", "#3a2414", "#9c5528", F.public, F.public, ""],
  ["cider-label", "accent", "Cider label", "Like a farmhouse cider label: apple green and a warm serif.", "#2a3a14", "#5c7a12", F.literata, F.literata, ""],
  ["harbour-chart", "accent", "Harbour chart", "Like a harbour chart: deep sea blue with red markers.", "#0a3a5a", "#bd3729", F.archivo, F.archivo, ""],
  ["violin-case", "accent", "Violin case", "Like the inside of a violin case: deep red-brown and a fine serif.", "#3a1414", "#8a3a1a", F.source, F.source, ""],

  // Sidebar: skills and education in a tinted panel on the left.
  ["passport", "sidebar", "Passport", "Like a passport page: blue panels and official type.", "#1a2a5a", "#3a5ab0", F.plex, F.plex, ""],
  ["cookbook", "sidebar", "Cookbook", "Like a family cookbook: warm brown and a friendly serif.", "#3a2a14", "#9b571a", F.literata, F.literata, ""],
  ["game-manual", "sidebar", "Game manual", "Like the manual for a video game: deep purple and bold type.", "#2a1a4a", "#6a3ab0", F.archivo, F.archivo, ""],
  ["garden-planner", "sidebar", "Garden planner", "Like a garden planner: leaf green panels and an easy sans.", "#1f3a1f", "#477f37", F.work, F.work, ""],
  ["boarding-pass", "sidebar", "Boarding pass", "Like a boarding pass: navy with a bright orange stub.", "#0a2a4a", "#c7430d", F.public, F.public, ""],
  ["encyclopedia", "sidebar", "Encyclopedia", "Like an old encyclopedia: dark brown and a classic serif.", "#2a1a10", "#8a3a1a", F.garamond, F.garamond, ""],
  ["clinic-card", "sidebar", "Clinic card", "Like a clinic appointment card: teal, clean and very readable.", "#0a3a3a", "#18807f", F.atkinson, F.atkinson, ""],
  ["record-sleeve", "sidebar", "Record sleeve", "Like a record sleeve: black with one red stripe.", "#1a1a1a", "#bd3729", F.franklin, F.franklin, ""],
];

const OPTION = {
  s: ["spacing", { c: "compact", r: "relaxed" }],
  z: ["size", { s: "small", l: "large" }],
  m: ["margins", { n: "narrow", w: "wide" }],
  a: ["align", { c: "center" }],
};

function options(code) {
  const out = {};
  for (const part of code.split(" ").filter(Boolean)) {
    const [k, v] = part.split(":");
    out[OPTION[k][0]] = OPTION[k][1][v];
  }
  return out;
}

export const WORLDS = ROWS.map(([id, base, label, thesis, primary, secondary, fontFamily, head, opts]) => ({
  id,
  base,
  label,
  summary: thesis,
  style: { primary, secondary, fontFamily, ...options(opts) },
  ...(head !== fontFamily ? { head } : {}),
}));
