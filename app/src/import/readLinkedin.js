import { problems } from "./errors.js";
import { openZip, isZip } from "./zip.js";
import { tableFromCsv } from "./csv.js";
import { LIMITS } from "./limits.js";

// LinkedIn's "Get a copy of your data" gives a zip of .csv files. These
// column names are the ones LinkedIn writes. Each row maps straight to a part
// with nothing to guess, so these parts are marked as sure.
const WANT = {
  profile: ["Profile.csv", ["First Name", "Last Name"]],
  positions: ["Positions.csv", ["Company Name", "Title"]],
  education: ["Education.csv", ["School Name"]],
  skills: ["Skills.csv", ["Name"]],
  certifications: ["Certifications.csv", ["Name"]],
  languages: ["Languages.csv", ["Name"]],
  emails: ["Email Addresses.csv", ["Email Address"]],
  phones: ["PhoneNumbers.csv", ["Number"]],
  projects: ["Projects.csv", ["Title"]],
  volunteering: ["Volunteering.csv", ["Company Name"]],
  honors: ["Honors.csv", ["Title"]],
};
const KEY = new RegExp(`(?:^|/)(${Object.values(WANT).map(([f]) => f.replace(/[.]/g, "\\.")).join("|")})$`, "i");

export const isLinkedinName = (name) => KEY.test(name);

// Reads the named CSV texts into one document of tables.
function tablesFrom(texts) {
  const out = {};
  for (const [key, [file, header]] of Object.entries(WANT)) {
    const hit = Object.keys(texts).find((n) => n.toLowerCase().endsWith(file.toLowerCase()));
    if (hit) out[key] = tableFromCsv(texts[hit], header);
  }
  return out;
}

// files: { "Positions.csv": text, ... }
export function linkedinFromTexts(texts) {
  const tables = tablesFrom(texts);
  if (!Object.values(tables).some((t) => t.length)) throw problems.empty();
  return { kind: "linkedin", pages: 1, lines: [], links: [], tables };
}

// The zip LinkedIn sends: only the files we use are unpacked.
export async function readLinkedinZip(bytes) {
  if (!isZip(bytes)) throw problems.damaged("zip file");
  const zip = openZip(bytes);
  const texts = {};
  for (const name of zip.names) {
    if (!KEY.test(name)) continue;
    texts[name] = await zip.text(name, LIMITS.zipEntryBytes);
  }
  if (!Object.keys(texts).length) throw problems.wrongType();
  return linkedinFromTexts(texts);
}
