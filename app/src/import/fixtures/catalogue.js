import { person } from "./people.js";
import * as pdf from "./pdf.js";
import * as word from "./word.js";
import { linkedinFiles, linkedinTruth, linkedinZip } from "./linkedin.js";
import { strToU8 } from "fflate";

// The proof set: every fixture is an invented person laid out in a different way. `make()` returns
// { files: [{ name, bytes }], truth } (or `error` for a file that must be refused).
const from = (name, maker, p, options) => ({
  async make() {
    const { bytes, truth } = await maker(person(p), options);
    return { files: [{ name, bytes }], truth };
  },
});

export const CATALOGUE = [
  { id: "pdf-one-column-title-first", ...from("a.pdf", pdf.onecolumn, "maya", { dates: "mon y" }) },
  { id: "pdf-one-column-german-slashes", ...from("a.pdf", pdf.onecolumn, "jonas", { dates: "mm/yyyy" }) },
  { id: "pdf-one-column-french-company-first", ...from("a.pdf", pdf.onecolumn, "camille", { dates: "month y", order: "company" }) },
  { id: "pdf-one-column-spanish-inline", ...from("a.pdf", pdf.onecolumn, "lucia", { dates: "month y", order: "inline" }) },
  { id: "pdf-one-column-portuguese-stacked", ...from("a.pdf", pdf.onecolumn, "tiago", { dates: "mm.yyyy", order: "stacked", caps: true }) },
  { id: "pdf-one-column-dutch-centred", ...from("a.pdf", pdf.onecolumn, "daan", { dates: "yyyy-mm", center: true, contact: "lines" }) },
  { id: "pdf-one-column-italian-years-only", ...from("a.pdf", pdf.onecolumn, "giulia", { dates: "y" }) },
  { id: "pdf-one-column-dash-bullets", ...from("a.pdf", pdf.onecolumn, "owen", { dates: "m/yyyy", bullet: "-", contact: "lines" }) },
  { id: "pdf-sidebar-english", ...from("a.pdf", pdf.sidebar, "priya", { dates: "mon y" }) },
  { id: "pdf-sidebar-german", ...from("a.pdf", pdf.sidebar, "jonas", { dates: "month y" }) },
  { id: "pdf-two-columns-spanish", ...from("a.pdf", pdf.twocolumn, "lucia", { dates: "mon y" }) },
  { id: "pdf-date-column-dutch", ...from("a.pdf", pdf.datecolumn, "daan", { dates: "mm.yyyy" }) },
  { id: "pdf-table-french", ...from("a.pdf", pdf.table, "camille", { dates: "mm/yyyy", labels: ["Poste", "Entreprise", "Période"] }) },
  { id: "pdf-table-english", ...from("a.pdf", pdf.table, "hana", { dates: "mon y" }) },
  { id: "pdf-linkedin-save-to-pdf", ...from("Profile.pdf", pdf.linkedinPdf, "maya", {}) },
  { id: "pdf-linkedin-save-to-pdf-two", ...from("Profile.pdf", pdf.linkedinPdf, "priya", {}) },
  { id: "pdf-odd-dates", ...from("a.pdf", pdf.onecolumn, "hana", { datesPer: ["mon. y", "mm.yyyy", "yyyy-mm"], sep: " – " }) },
  { id: "pdf-two-languages", ...from("a.pdf", pdf.onecolumn, "jonas", { lang: "en", dates: "mon y" }) },
  { id: "pdf-three-pages", ...from("a.pdf", pdf.onecolumn, "maya", { size: 12, footer: true, dates: "mon y", jobs: [...person("maya").jobs, ...person("owen").jobs, ...person("hana").jobs, ...person("priya").jobs, ...person("giulia").jobs.slice(0, 1)] }) },
  { id: "pdf-no-bullet-marks", ...from("a.pdf", pdf.onecolumn, "giulia", { dates: "month y", bullet: "", order: "inline", caps: true }) },
  { id: "pdf-no-bullet-marks-indented", ...from("a.pdf", pdf.onecolumn, "maya", { dates: "mon y", bullet: "", hang: 14 }) },
  { id: "pdf-no-bullet-marks-dates-inline", ...from("a.pdf", pdf.onecolumn, "owen", { dates: "mon y", bullet: "", hang: 14, order: "inline" }) },
  { id: "pdf-two-flowing-columns", ...from("a.pdf", pdf.flowing, "lucia", { dates: "mon y", cut: 230 }) },
  { id: "pdf-small-print-spanish", ...from("a.pdf", pdf.onecolumn, "lucia", { dates: "mon y", size: 9, order: "company", contactSep: "  ·  " }) },
  { id: "docx-styles", ...from("a.docx", word.styled, "maya", { dates: "mon y" }) },
  { id: "docx-styles-german", ...from("a.docx", word.styled, "jonas", { dates: "mm/yyyy" }) },
  { id: "docx-plain", ...from("a.docx", word.plain, "owen", { dates: "month y" }) },
  { id: "docx-plain-english-two", ...from("a.docx", word.plain, "priya", { dates: "mon y" }) },
  { id: "docx-label-table", ...from("a.docx", word.labelTable, "jonas", { dates: "mm/yyyy" }) },
  { id: "docx-sidebar-table", ...from("a.docx", word.sidebarTable, "camille", { dates: "month y" }) },
  { id: "docx-date-table", ...from("a.docx", word.dateTable, "daan", { dates: "mm.yyyy" }) },
  {
    id: "linkedin-zip",
    async make() {
      return { files: [{ name: "Basic_LinkedInDataExport.zip", bytes: linkedinZip(person("maya")) }], truth: linkedinTruth(person("maya")) };
    },
  },
  {
    id: "linkedin-zip-spanish",
    async make() {
      return { files: [{ name: "export.zip", bytes: linkedinZip(person("lucia")) }], truth: linkedinTruth(person("lucia")) };
    },
  },
  {
    id: "linkedin-csv-files",
    async make() {
      const files = linkedinFiles(person("priya"));
      return { files: Object.entries(files).map(([name, text]) => ({ name, bytes: strToU8(text) })), truth: linkedinTruth(person("priya")) };
    },
  },
];

export const SCAN = { id: "pdf-scan", async make() { return { files: [{ name: "scan.pdf", bytes: (await pdf.scan()).bytes }] }; } };
