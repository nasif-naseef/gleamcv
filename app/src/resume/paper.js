// Paper sizes for the printed page, at the browser's 96 px per inch. The
// preview lays the page out at `width`, the page breaks fall every `height`
// less the 12mm top and bottom margins, and print uses `css` for @page size.
const MM = 96 / 25.4;

export const PAPERS = {
  a4: { id: "a4", label: "A4", width: 794, height: 297 * MM, css: "A4", size: "210 × 297 mm" },
  letter: { id: "letter", label: "US Letter", width: 816, height: 1056, css: "letter", size: "8.5 × 11 in" },
};

export const PRINT_MARGIN_MM = 12;

export const paperFor = (resume) => PAPERS[resume?.theme?.paper] ?? PAPERS.a4;

// Regions where Letter is the usual paper. Only new resumes use this: a saved
// one keeps its paper, so nothing changes under anyone.
const LETTER_REGIONS = new Set(["US", "CA", "MX", "PH", "PR", "CL", "CO", "VE", "GT", "CR", "PA", "DO", "SV", "NI", "BZ"]);

export function localePaper(languages) {
  const first = Array.isArray(languages) ? languages[0] : undefined;
  if (typeof first !== "string") return "a4";
  const region = first.split(/[-_]/).slice(1).find((part) => /^[a-z]{2}$/i.test(part));
  return region && LETTER_REGIONS.has(region.toUpperCase()) ? "letter" : "a4";
}

// The browser's paper, for a brand-new resume in the app.
export function browserPaper() {
  const nav = globalThis.navigator;
  return localePaper(nav?.languages?.length ? nav.languages : [nav?.language]);
}

// The print stylesheet: 12mm top and bottom so every page gets a margin.
// Paper.jsx uses the same numbers to draw the page breaks.
export const pageStyle = (paper) => `
  @page { size: ${(PAPERS[paper] ?? PAPERS.a4).css}; margin: ${PRINT_MARGIN_MM}mm 0; }
  html, body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
`;
