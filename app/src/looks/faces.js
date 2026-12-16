// The faces the new templates draw with: 17 open-licensed families, each a
// static build (one file per weight), so the printed PDF keeps real space
// characters in its text. Variable fonts print as Type 3 glyphs with no space
// characters (audit page-6), which is why the old "... Variable" faces are not
// used here.
//
// `family` is the CSS name and what theme.fontFamily stores. `pkg` is the
// @fontsource package the files come from. `bundled` lists the weights that
// app/src/main.jsx already loads, so fonts/looks.css skips them. Every face
// has its licence text in app/src/fonts/OFL-<licence>.txt. The browser only
// downloads a file when a page uses its weight, so a face costs nothing until
// a template picks it. `npm run looks:faces` rewrites fonts/looks.css from this list.
export const FACES = [
  { family: "IBM Plex Sans", pkg: "ibm-plex-sans", kind: "sans", weights: [400, 500, 600, 700], bundled: [400, 500, 600, 700], licence: "IBMPlex" },
  { family: "Atkinson Hyperlegible", pkg: "atkinson-hyperlegible", kind: "sans", weights: [400, 700], bundled: [400, 700], licence: "Atkinson" },
  { family: "Instrument Sans", pkg: "instrument-sans", kind: "sans", weights: [400, 500, 600, 700], licence: "InstrumentSans" },
  { family: "Work Sans", pkg: "work-sans", kind: "sans", weights: [400, 500, 600, 700], licence: "WorkSans" },
  { family: "Libre Franklin", pkg: "libre-franklin", kind: "sans", weights: [400, 500, 600, 700, 800], licence: "LibreFranklin" },
  { family: "Archivo", pkg: "archivo", kind: "sans", weights: [400, 500, 600, 700, 800], licence: "Archivo" },
  { family: "Mona Sans", pkg: "mona-sans", kind: "sans", weights: [400, 500, 600, 700, 800], licence: "MonaSans" },
  { family: "Space Grotesk", pkg: "space-grotesk", kind: "sans", weights: [400, 500, 600, 700], licence: "SpaceGrotesk" },
  { family: "Barlow Condensed", pkg: "barlow-condensed", kind: "sans", weights: [500, 600, 700, 800], licence: "BarlowCondensed" },
  { family: "Source Serif 4", pkg: "source-serif-4", kind: "serif", weights: [400, 500, 600, 700], italic: [400], licence: "SourceSerif" },
  { family: "Literata", pkg: "literata", kind: "serif", weights: [400, 500, 600, 700], italic: [400], licence: "Literata" },
  { family: "EB Garamond", pkg: "eb-garamond", kind: "serif", weights: [400, 500, 600, 700], italic: [400], licence: "EBGaramond" },
  { family: "IBM Plex Serif", pkg: "ibm-plex-serif", kind: "serif", weights: [400, 500, 600, 700], italic: [400], bundled: [400, 600], licence: "IBMPlex" },
  { family: "Instrument Serif", pkg: "instrument-serif", kind: "serif", weights: [400], italic: [400], licence: "InstrumentSerif" },
  { family: "Newsreader", pkg: "newsreader", kind: "serif", weights: [400, 500, 600, 700], italic: [400], licence: "Newsreader" },
  { family: "Fraunces", pkg: "fraunces", kind: "serif", weights: [400, 500, 600, 700], licence: "Fraunces" },
  { family: "IBM Plex Mono", pkg: "ibm-plex-mono", kind: "mono", weights: [400, 500, 600], licence: "IBMPlex" },
];

export const FACE_FAMILIES = FACES.map((f) => f.family);
export const faceOf = (family) => FACES.find((f) => f.family === family);
export const isFace = (family) => FACE_FAMILIES.includes(family);

// The CSS generic family to fall back on.
export const GENERIC = { sans: "sans-serif", serif: "serif", mono: "monospace" };
