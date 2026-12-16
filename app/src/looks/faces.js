// The faces the new templates draw with: 17 open-licensed families, each a
// static build (one file per weight), so the printed PDF keeps real space
// characters in its text. Variable fonts print as Type 3 glyphs with no space
// characters (audit page-6), which is why the old "... Variable" faces are not
// used here.
//
// `space` is the narrowest space the face has at any weight, in em (see
// wordSpacing). `family` is the CSS name and what theme.fontFamily stores. `pkg` is the
// @fontsource package the files come from. `bundled` lists the weights that
// app/src/main.jsx already loads, so fonts/looks.css skips them. A face the older templates
// load too (IBM Plex Sans, IBM Plex Serif, Atkinson Hyperlegible) gets no other weight and no
// italic here: one more file would change what they print, and they must print as they did.
// Every face has its licence text in app/src/fonts/OFL-<licence>.txt. The browser only
// downloads a file when a page uses its weight, so a face costs nothing until a template
// picks it. `npm run looks:faces` rewrites fonts/looks.css from this list.
export const FACES = [
  { family: "IBM Plex Sans", space: 0.236, pkg: "ibm-plex-sans", kind: "sans", weights: [400, 500, 600, 700], bundled: [400, 500, 600, 700], licence: "IBMPlex" },
  { family: "Atkinson Hyperlegible", space: 0.28, pkg: "atkinson-hyperlegible", kind: "sans", weights: [400, 700], bundled: [400, 700], licence: "Atkinson" },
  { family: "Instrument Sans", space: 0.19, pkg: "instrument-sans", kind: "sans", weights: [400, 500, 600, 700], licence: "InstrumentSans" },
  { family: "Work Sans", space: 0.25, pkg: "work-sans", kind: "sans", weights: [400, 500, 600, 700], licence: "WorkSans" },
  { family: "Libre Franklin", space: 0.2, pkg: "libre-franklin", kind: "sans", weights: [400, 500, 600, 700, 800], licence: "LibreFranklin" },
  { family: "Archivo", space: 0.18, pkg: "archivo", kind: "sans", weights: [400, 500, 600, 700, 800], licence: "Archivo" },
  { family: "Mona Sans", space: 0.203, pkg: "mona-sans", kind: "sans", weights: [400, 500, 600, 700, 800], licence: "MonaSans" },
  { family: "Space Grotesk", space: 0.254, pkg: "space-grotesk", kind: "sans", weights: [400, 500, 600, 700], licence: "SpaceGrotesk" },
  { family: "Barlow Condensed", space: 0.2, pkg: "barlow-condensed", kind: "sans", weights: [500, 600, 700, 800], licence: "BarlowCondensed" },
  { family: "Source Serif 4", space: 0.211, pkg: "source-serif-4", kind: "serif", weights: [400, 500, 600, 700], italic: [400], licence: "SourceSerif" },
  { family: "Literata", space: 0.19, pkg: "literata", kind: "serif", weights: [400, 500, 600, 700], italic: [400], licence: "Literata" },
  { family: "EB Garamond", space: 0.2, pkg: "eb-garamond", kind: "serif", weights: [400, 500, 600, 700], italic: [400], licence: "EBGaramond" },
  { family: "IBM Plex Serif", space: 0.232, pkg: "ibm-plex-serif", kind: "serif", weights: [400, 600], bundled: [400, 600], licence: "IBMPlex" },
  { family: "Instrument Serif", space: 0.17, pkg: "instrument-serif", kind: "serif", weights: [400], italic: [400], licence: "InstrumentSerif" },
  { family: "Newsreader", space: 0.205, pkg: "newsreader", kind: "serif", weights: [400, 500, 600, 700], italic: [400], licence: "Newsreader" },
  { family: "Fraunces", space: 0.2035, pkg: "fraunces", kind: "serif", weights: [400, 500, 600, 700], licence: "Fraunces" },
  { family: "IBM Plex Mono", space: 0.6, pkg: "ibm-plex-mono", kind: "mono", weights: [400, 500, 600], licence: "IBMPlex" },
];

export const FACE_FAMILIES = FACES.map((f) => f.family);
export const faceOf = (family) => FACES.find((f) => f.family === family);
export const isFace = (family) => FACE_FAMILIES.includes(family);

// The CSS generic family to fall back on.
export const GENERIC = { sans: "sans-serif", serif: "serif", mono: "monospace" };

// Chrome prints each glyph on its own, so a PDF has no space characters: a
// word break is only a gap, and a reader that finds words by gap size (poppler,
// and parsers like it) joins words when the gap is under about a fifth of an
// em, which is how most faces set their space. A little word-spacing keeps the
// gap above that line, so the text reads "Maya Okafor" and not "MayaOkafor".
// The page must be set with this on every word (parts/base.css), and tight
// tracking in a heading narrows a gap further, so headings get more.
export const MIN_GAP = 0.27; // em, the narrowest space that survives
export const spaceOf = (family) => faceOf(family)?.space ?? 0.2;
export const wordSpacing = (family, tracking = 0) => Math.max(0, +(MIN_GAP - spaceOf(family) - tracking).toFixed(3));
